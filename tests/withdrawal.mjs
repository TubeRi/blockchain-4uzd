import assert from "node:assert/strict";

const withdrawnTopic = "0x7084f5476618d8e60b11ef0d7d3f06914655adb8793e28ff7f018d4c76d505d5";
const paymentReceivedTopic = "0x7128ad733d5a1939f75b6dfdd7005c9398a0e64b969794de118683c0082caf08";

export async function runWithdrawalTests(client, rpc) {
  const recipient = await client.deployContract("tests/WithdrawalRecipient.sol:WithdrawalRecipient");
  const invoke = (signature, address) => client.transact(
    0, recipient.address, client.calldata(signature, address, recipient.selectors)
  );
  const balance = async address => BigInt(await rpc("eth_getBalance", [address, "latest"]));
  const delivery = await client.read("delivery()", undefined, recipient.address, recipient.selectors);
  client.contract = "0x" + delivery.toString(16).padStart(40, "0");

  assert.equal(await client.order(1), true);
  assert.equal((await invoke("confirm(address)", client.accounts[2])).status, "0x1");
  assert.equal(await client.markDelivered(2), true);
  assert.equal(await client.accept(1), true);

  const rejected = await invoke("withdraw()");
  assert.equal(rejected.status, "0x0", "Recipient must reject payment");
  assert.deepEqual(rejected.logs, []);
  assert.equal(await client.read("credit(address)", recipient.address), client.price);
  assert.equal(await balance(client.contract), client.price);
  assert.equal(await balance(recipient.address), 0n);

  assert.equal((await invoke("allowPayment()")).status, "0x1");
  const paid = await invoke("withdraw()");
  assert.equal(paid.status, "0x1");
  assert.deepEqual(paid.logs.map(log => [log.address.toLowerCase(), log.topics[0]]), [
    [client.contract, withdrawnTopic],
    [recipient.address, paymentReceivedTopic]
  ]);
  assert.equal(await client.read("credit(address)", recipient.address), 0n);
  assert.equal(await balance(client.contract), 0n);
  assert.equal(await balance(recipient.address), client.price);
}
