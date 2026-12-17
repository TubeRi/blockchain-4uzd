import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";

const roles = ["Pardavėjas", "Pirkėjas", "Kurjeris", "Stebėtojas"];
const [seller, buyer, courier, outsider] = [0, 1, 2, 3];
const docs = new URL("../docs/", import.meta.url);

export async function measureGas(client, rpc) {
  const rows = [];
  let scenario = "Diegimas";
  async function record(role, action, receipt, success = true) {
    assert.equal(receipt.status, success ? "0x1" : "0x0", action);
    const tx = await rpc("eth_getTransactionByHash", [receipt.transactionHash]);
    const gas = Number(receipt.gasUsed);
    const price = BigInt(receipt.effectiveGasPrice);
    rows.push({ scenario, action, role: roles[role], block: Number(receipt.blockNumber),
      status: Number(receipt.status), limit: Number(tx.gas), gas, price,
      fee: BigInt(gas) * price, hash: receipt.transactionHash });
  }

  async function send(role, action, success = true) {
    const address = action === "confirm(address)" ? client.accounts[courier] : "";
    const data = client.calldata(action, address);
    const value = action === "order()" ? client.price : 0n;
    const receipt = await client.transact(role, client.contract, data, value);
    await record(role, action, receipt, success);
  }

  async function timeout(role, action) {
    await rpc("evm_setNextBlockTimestamp", [Number(await client.read("deadline()"))]);
    await send(role, action);
  }

  const deployment = await client.deploy();
  await record(seller, "constructor", await rpc("eth_getTransactionReceipt", [deployment.transactionHash]));
  const cases = [
    ["Pirkėjas patvirtina", "accept"],
    ["Pirkėjas atšaukia", "cancel"],
    ["Pardavėjas vėluoja", "confirmation"],
    ["Kurjeris vėluoja", "delivery"],
    ["Pirkėjas nepatvirtina", "claim"]
  ];
  for (const [name, path] of cases) {
    scenario = name;
    await send(buyer, "order()");
    if (path === "cancel") await send(buyer, "cancel()");
    else if (path === "confirmation") await timeout(buyer, "expire()");
    else {
      await send(seller, "confirm(address)");
      if (path === "delivery") await timeout(buyer, "expire()");
      else {
        await send(courier, "markDelivered()");
        if (path === "claim") await timeout(seller, "claimPayment()");
        else await send(buyer, "accept()");
      }
    }
    await send(["claim", "accept"].includes(path) ? seller : buyer, "withdraw()");
    await send(seller, "relist()");
    assert.deepEqual(await client.snapshot(), [0n, 0n, 0n, 0n, 0n]);
  }
  scenario = "Atmestas veiksmas";
  await send(outsider, "withdraw()", false);
  await report(rows, cases);
}

async function report(rows, cases) {
  const csv = [Object.keys(rows[0]), ...rows.map(Object.values)].map(row => row.join(",")).join("\n");
  await writeFile(new URL("gas.csv", docs), csv + "\n");
  const totals = cases.map(([name]) => {
    const cycle = rows.filter(row => row.scenario === name);
    const relist = cycle.at(-1).gas;
    const total = cycle.reduce((sum, row) => sum + row.gas, 0);
    const fee = cycle.reduce((sum, row) => sum + row.fee, 0n);
    return { name, purchase: total - relist, relist, total, fee };
  });
  console.table(totals);
  const max = Math.max(...totals.map(row => row.total));
  const bars = totals.map(({name, purchase, total}, i) => {
    const width = Math.round(purchase * 400 / max);
    const full = Math.round(total * 400 / max);
    return `<g transform="translate(20 ${70 + i * 44})">
      <text y="17">${name}</text>
      <rect x="200" width="${width}" height="22" fill="#146151"/>
      <rect x="${200 + width}" width="${full - width}" height="22" fill="#e1a443"/>
      <text x="690" y="17" text-anchor="end">${total}</text>
    </g>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 305" font-family="Arial,sans-serif" font-size="16" fill="#173931">
    <title>Viso ciklo sąnaudos dujų vienetais</title>
    <rect width="740" height="305" fill="#f5faf8"/>
    <text x="20" y="35" font-weight="bold">Dujų vienetai</text>
    <rect x="220" y="22" width="14" height="14" fill="#146151"/>
    <text x="242" y="35">Iki išmokos</text>
    <rect x="400" y="22" width="14" height="14" fill="#e1a443"/>
    <text x="422" y="35">Pakartotinis skelbimas</text>
    ${bars.join("\n")}
  </svg>`;
  await writeFile(new URL("gas-chart.svg", docs), svg + "\n");
  console.log("Saved docs/gas.csv and docs/gas-chart.svg");
}
