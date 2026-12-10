import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { runTests } from "../tests/delivery.mjs";
import { runWithdrawalTests } from "../tests/withdrawal.mjs";
import { serve } from "./web.mjs";

const rpcUrl = process.env.DELIVERY_RPC_URL || "http://127.0.0.1:8545";
const projectRoot = new URL("../", import.meta.url);

async function rpc(method, params = []) {
  if (!/^https?:\/\//i.test(rpcUrl)) {
    const output = execFileSync("cast", [
      "rpc", "--rpc-url", rpcUrl, "--raw", method, JSON.stringify(params)
    ], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 5000 });
    return JSON.parse(output);
  }
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error(method + " returned HTTP " + response.status);
  const { result, error } = await response.json();
  if (error) throw new Error(method + ": " + error.message);
  return result;
}

class Client {
  product = "Backpack";
  price = 10n ** 18n;

  constructor(accounts) {
    this.accounts = accounts;
  }

  async deploy() {
    const deployment = await this.deployContract("contracts/Delivery.sol:Delivery", [
      this.product, this.price.toString()
    ]);
    this.contract = deployment.address;
    this.selectors = deployment.selectors;
  }

  async deployContract(target, args = []) {
    const output = execFileSync("forge", [
      "create", target, "--rpc-url", rpcUrl,
      "--broadcast", "--unlocked", "--from", this.accounts[0], "--json",
      ...(args.length ? ["--constructor-args", ...args] : [])
    ], { cwd: projectRoot, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
    const { deployedTo } = JSON.parse(output);
    if (!/^0x[0-9a-f]{40}$/i.test(deployedTo)) throw new Error("Missing deployment address");
    const [source, name] = target.split(":");
    const artifact = await readFile(new URL("../out/" + source.split("/").at(-1) + "/" + name + ".json", import.meta.url), "utf8");
    return { address: deployedTo.toLowerCase(), selectors: JSON.parse(artifact).methodIdentifiers };
  }

  calldata(signature, address = "", selectors = this.selectors) {
    return "0x" + selectors[signature] + address.slice(2).padStart(address ? 64 : 0, "0");
  }

  async read(signature, address, target = this.contract, selectors = this.selectors) {
    return BigInt(await rpc("eth_call", [
      { to: target, data: this.calldata(signature, address, selectors) }, "latest"
    ]));
  }

  async snapshot() {
    return Promise.all([
      this.read("state()"), this.read("escrow()"),
      this.read("credit(address)", this.accounts[0]),
      this.read("credit(address)", this.accounts[1]),
      rpc("eth_getBalance", [this.contract, "latest"]).then(BigInt)
    ]);
  }

  async send(role, signature, { address, value = 0n } = {}) {
    const receipt = await this.transact(role, this.contract, this.calldata(signature, address), value);
    return receipt.status === "0x1";
  }

  async transact(role, to, data, value = 0n) {
    const hash = await rpc("eth_sendTransaction", [{
      from: this.accounts[role], to, data,
      gas: "0x7a120", value: "0x" + value.toString(16)
    }]);
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const receipt = await rpc("eth_getTransactionReceipt", [hash]);
      if (receipt) {
        if (["0x1", "0x0"].includes(receipt.status)) return receipt;
        throw new Error("Unexpected transaction status for " + hash);
      }
      await delay(100);
    }
    throw new Error("Timed out waiting for transaction " + hash);
  }

  order(role, exactPrice = true) {
    return this.send(role, "order()", { value: exactPrice ? this.price : 1n });
  }

  confirm(role, courier) {
    return this.send(role, "confirm(address)", { address: this.accounts[courier] });
  }

  markDelivered(role) { return this.send(role, "markDelivered()"); }
  accept(role) { return this.send(role, "accept()"); }
  cancel(role) { return this.send(role, "cancel()"); }
  withdraw(role) { return this.send(role, "withdraw()"); }
}

async function main() {
  const [mode] = process.argv.slice(2);
  if (process.argv.length !== 3 || !["deploy", "test", "serve"].includes(mode)) {
    throw new Error("Usage: node src/delivery.mjs deploy|test|serve");
  }
  if (mode === "serve") {
    await serve();
    return;
  }

  const accounts = await rpc("eth_accounts");
  if (accounts.length < 4) throw new Error("Anvil must expose at least four accounts");
  const client = new Client(accounts);
  if (mode === "test") {
    await runTests(client);
    await runWithdrawalTests(client, rpc);
    console.log("Passed purchase, delivery, cancellation, refund, access and withdrawal regression checks");
    return;
  }

  await client.deploy();
  const [seller, buyer, courier, outsider] = accounts;
  console.log([
    "Product: " + client.product, "Price (wei): " + client.price,
    "Contract: " + client.contract, "Seller: " + seller, "Buyer: " + buyer,
    "Courier: " + courier, "Outsider: " + outsider
  ].join("\n"));
}

try {
  await main();
} catch (error) {
  console.error(error.cause ? error.message + ": " + error.cause.message : error.message);
  process.exitCode = 1;
}
