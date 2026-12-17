import { execFileSync, spawn } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { setTimeout as delay } from "node:timers/promises";
import { runTests, testDeadlines } from "../tests/delivery.mjs";
import { runWithdrawalTests } from "../tests/withdrawal.mjs";
import { serve } from "./web.mjs";

let rpcUrl = process.env.DELIVERY_RPC_URL || "http://127.0.0.1:8545";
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
    return deployment;
  }

  async deployContract(target, args = []) {
    const output = execFileSync("forge", [
      "create", target, "--rpc-url", rpcUrl,
      "--broadcast", "--unlocked", "--from", this.accounts[0], "--json",
      ...(args.length ? ["--constructor-args", ...args] : [])
    ], { cwd: projectRoot, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
    const { deployedTo, transactionHash } = JSON.parse(output);
    if (!/^0x[0-9a-f]{40}$/i.test(deployedTo)) throw new Error("Missing deployment address");
    const [source, name] = target.split(":");
    const artifact = await readFile(new URL("../out/" + source.split("/").at(-1) + "/" + name + ".json", import.meta.url), "utf8");
    const { abi, methodIdentifiers } = JSON.parse(artifact);
    return { address: deployedTo.toLowerCase(), transactionHash, abi, selectors: methodIdentifiers };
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
  relist(role) { return this.send(role, "relist()"); }
  withdraw(role) { return this.send(role, "withdraw()"); }
}

// One-time migration from an Anvil session started without --state.
async function saveNetwork() {
  if (rpcUrl !== "http://127.0.0.1:8545" || await rpc("eth_chainId") !== "0x539") {
    throw new Error("Save requires local Anvil on port 8545, chain ID 1337.");
  }
  const dump = await rpc("anvil_dumpState");
  const bytes = Buffer.from(dump.slice(2), "hex");
  const json = bytes[0] === 0x1f ? gunzipSync(bytes) : bytes;
  const state = JSON.parse(json);
  if (!state.accounts || !state.block) throw new Error("Invalid Anvil snapshot");
  await mkdir(new URL(".anvil/", projectRoot), { recursive: true });
  const temporary = new URL(`.anvil/snapshot-${process.pid}.tmp`, projectRoot);
  await writeFile(temporary, json);
  await rename(temporary, new URL(".anvil/state.json", projectRoot));
  console.log("Saved local Anvil state at block", BigInt(state.block.number).toString());
}

async function startNetwork() {
  await mkdir(new URL(".anvil/", projectRoot), { recursive: true });
  const child = spawn("anvil", [
    "--host", "127.0.0.1", "--port", "8545", "--chain-id", "1337", "--accounts", "4",
    "--state", ".anvil/state.json", "--state-interval", "5"
  ], { cwd: projectRoot, stdio: "inherit" });
  // Ctrl+C reaches both processes. Give Anvil time to finish its final save.
  process.on("SIGINT", () => {});
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", code => {
      process.exitCode = code ?? 0;
      resolve();
    });
  });
}

async function main() {
  const [mode] = process.argv.slice(2);
  if (process.argv.length !== 3 || !["network", "save", "deploy", "test", "gas", "serve"].includes(mode)) {
    throw new Error("Usage: node src/delivery.mjs network|save|deploy|test|gas|serve");
  }
  if (mode === "gas") {
    const { measureGas } = await import("../tests/gas.mjs");
    const node = spawn("anvil", ["--port", "0", "--host", "127.0.0.1", "--chain-id", "1337", "--accounts", "4"],
      { stdio: ["ignore", "pipe", "inherit"] });
    try {
      // Only use the ephemeral port announced by our own Anvil process.
      rpcUrl = await new Promise((resolve, reject) => {
        node.once("error", reject);
        node.once("exit", () => reject(new Error("Anvil stopped before startup")));
        let output = "";
        node.stdout.on("data", chunk => {
          output = (output + chunk).slice(-4096);
          const port = output.match(/Listening on 127\.0\.0\.1:(\d+)/);
          if (port) resolve("http://127.0.0.1:" + port[1]);
        });
      });
      return await measureGas(new Client(await rpc("eth_accounts")), rpc);
    } finally {
      node.kill();
    }
  }
  if (mode === "network") return startNetwork();
  if (mode === "save") return saveNetwork();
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
    // Time travel only on the dedicated test node, never on the demo chain.
    if (rpcUrl === "http://127.0.0.1:18557") {
      await testDeadlines(client, rpc);
      console.log("Passed confirmation, delivery and buyer receipt deadline checks");
    } else {
      console.log("Skipped time travel. See README for isolated deadline tests.");
    }
    console.log("Passed purchase, delivery, cancellation, refund, relisting, access and withdrawal regression checks");
    return;
  }

  const chainId = await rpc("eth_chainId");
  const deployment = await client.deploy();
  const [seller, buyer, courier, outsider] = accounts;
  const config = new URL("web/contract.json", projectRoot);
  const temporary = new URL(`web/contract.${process.pid}.tmp`, projectRoot);
  await writeFile(temporary, JSON.stringify({
    ...deployment, chainId, demoCourier: courier
  }, null, 2) + "\n");
  await rename(temporary, config);
  console.log([
    "Product: " + client.product, "Price (wei): " + client.price,
    "Contract: " + client.contract, "Seller: " + seller, "Buyer: " + buyer,
    "Courier: " + courier, "Outsider: " + outsider,
    "DApp configuration saved to web/contract.json"
  ].join("\n"));
}

try {
  await main();
} catch (error) {
  console.error(error.cause ? error.message + ": " + error.cause.message : error.message);
  process.exitCode = 1;
}
