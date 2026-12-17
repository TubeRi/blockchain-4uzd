import assert from "node:assert/strict";

const [Seller, Buyer, Courier, Outsider] = [0, 1, 2, 3];

async function expectSnapshot(client, expected) {
  assert.deepEqual(await client.snapshot(), expected.split(" ").map(BigInt));
}

async function purchaseAndDeliver(client) {
  await client.deploy();
  await expectSnapshot(client, "0 0 0 0 0");
  assert.equal(await client.order(Seller), false, "Seller orders own product");
  assert.equal(await client.order(Buyer, false), false, "Wrong payment");
  await expectSnapshot(client, "0 0 0 0 0");
  assert.equal(await client.order(Buyer), true, "Order");
  assert.equal(await client.order(Outsider), false, "Second order");
  assert.equal(await client.markDelivered(Courier), false, "Delivery before confirmation");
  await expectSnapshot(client, "1 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.confirm(Buyer, Courier), false, "Buyer confirms");
  assert.equal(await client.confirm(Seller, Buyer), false, "Seller assigns buyer as courier");
  assert.equal(await client.confirm(Seller, Seller), false, "Seller assigns own address as courier");
  await expectSnapshot(client, "1 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.confirm(Seller, Courier), true, "Seller confirms");
  assert.equal(await client.confirm(Seller, Outsider), false, "Courier reassignment");
  assert.equal(await client.cancel(Buyer), false, "Late cancellation");
  assert.equal(await client.accept(Buyer), false, "Buyer accepts before delivery");
  assert.equal(await client.markDelivered(Outsider), false, "Outsider marks delivered");
  await expectSnapshot(client, "2 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.markDelivered(Courier), true, "Courier marks delivered");
  assert.equal(await client.markDelivered(Courier), false, "Courier marks delivered twice");
  assert.equal(await client.accept(Outsider), false, "Outsider accepts delivery");
  await expectSnapshot(client, "3 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.accept(Buyer), true, "Buyer accepts");
  assert.equal(await client.accept(Buyer), false, "Buyer accepts twice");
  await expectSnapshot(client, "4 0 " + client.price + " 0 " + client.price);
  assert.equal(await client.withdraw(Outsider), false, "Outsider withdraws");
  assert.equal(await client.relist(Seller), false, "Wait for seller payout");
  assert.equal(await client.withdraw(Seller), true, "Seller withdraws");
  assert.equal(await client.withdraw(Seller), false, "Seller withdraws twice");
  await expectSnapshot(client, "4 0 0 0 0");
  assert.equal(await client.relist(Buyer), false);
  assert.equal(await client.relist(Seller), true);
  assert.equal(await client.read("courier()"), 0n);
  assert.equal(await client.read("buyer()"), 0n);
  assert.equal(await client.order(Outsider), true);
}

async function cancelAndRefund(client) {
  await client.deploy();
  assert.equal(await client.order(Buyer), true, "Order before cancellation");
  assert.equal(await client.cancel(Seller), false, "Seller cancels");
  assert.equal(await client.cancel(Outsider), false, "Outsider cancels");
  await expectSnapshot(client, "1 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.cancel(Buyer), true, "Buyer cancels");
  assert.equal(await client.cancel(Buyer), false, "Buyer cancels twice");
  await expectSnapshot(client, "5 0 0 " + client.price + " " + client.price);
  assert.equal(await client.confirm(Seller, Courier), false, "Seller confirms cancelled order");
  assert.equal(await client.withdraw(Seller), false, "Seller withdraws refund");
  assert.equal(await client.relist(Seller), false, "Refund must be withdrawn first");
  await expectSnapshot(client, "5 0 0 " + client.price + " " + client.price);
  assert.equal(await client.withdraw(Buyer), true, "Buyer withdraws refund");
  assert.equal(await client.withdraw(Buyer), false, "Buyer withdraws twice");
  await expectSnapshot(client, "5 0 0 0 0");
  assert.equal(await client.relist(Buyer), false, "Only seller can relist");
  assert.equal(await client.relist(Seller), true);
  assert.equal(await client.relist(Seller), false);
  assert.equal(await client.read("buyer()"), 0n);
  await expectSnapshot(client, "0 0 0 0 0");
  assert.equal(await client.order(Outsider), true, "Another buyer orders same listing");
  assert.equal(await client.cancel(Buyer), false, "Previous buyer cannot cancel");
  assert.equal(await client.withdraw(Buyer), false, "No repeat refund");
  assert.equal(await client.cancel(Outsider), true);
  assert.equal(await client.withdraw(Outsider), true);
  assert.equal(await client.relist(Seller), true);
  assert.equal(await client.order(Buyer), true, "Original buyer can return");
  await expectSnapshot(client, "1 " + client.price + " 0 0 " + client.price);
}

export async function runTests(client) {
  await purchaseAndDeliver(client);
  await cancelAndRefund(client);
}

export async function testDeadlines(client, rpc) {
  await client.deploy();
  for (const stage of ["confirmation", "delivery"]) {
    assert.equal(await client.order(Buyer), true);
    if (stage === "delivery") assert.equal(await client.confirm(Seller, Courier), true);
    const deadline = Number(await client.read("deadline()"));
    const block = await rpc("eth_getBlockByNumber", ["latest", false]);
    assert.equal(deadline - Number(block.timestamp), stage === "confirmation" ? 60 : 120);
    await rpc("evm_setNextBlockTimestamp", [deadline - 1]);
    assert.equal(await client.send(Outsider, "expire()"), false, "Too early");
    await rpc("evm_setNextBlockTimestamp", [deadline]);
    const late = stage === "confirmation"
      ? await client.confirm(Seller, Courier) : await client.markDelivered(Courier);
    assert.equal(late, false, "Deadline is exclusive");
    assert.equal(await client.send(Outsider, "expire()"), true);
    assert.equal(await client.send(Outsider, "expire()"), false);
    await expectSnapshot(client, "5 0 0 " + client.price + " " + client.price);
    assert.equal(await client.read("deadline()"), 0n);
    assert.equal(await client.relist(Seller), false);
    assert.equal(await client.withdraw(Outsider), false);
    assert.equal(await client.withdraw(Buyer), true);
    assert.equal(await client.withdraw(Buyer), false);
    assert.equal(await client.relist(Seller), true);
    assert.equal(await client.read("courier()"), 0n);
    await expectSnapshot(client, "0 0 0 0 0");
  }

  assert.equal(await client.order(Buyer), true);
  assert.equal(await client.confirm(Seller, Courier), true);
  assert.equal(await client.markDelivered(Courier), true);
  const cutoff = Number(await client.read("deadline()"));
  const delivered = await rpc("eth_getBlockByNumber", ["latest", false]);
  assert.equal(cutoff - Number(delivered.timestamp), 60);
  await rpc("evm_setNextBlockTimestamp", [cutoff - 1]);
  assert.equal(await client.send(Seller, "claimPayment()"), false);
  await rpc("evm_setNextBlockTimestamp", [cutoff]);
  assert.equal(await client.accept(Buyer), false);
  assert.equal(await client.send(Buyer, "expire()"), false);
  assert.equal(await client.send(Outsider, "claimPayment()"), false);
  await expectSnapshot(client, "3 " + client.price + " 0 0 " + client.price);
  assert.equal(await client.send(Seller, "claimPayment()"), true);
  assert.equal(await client.read("deadline()"), 0n);
  assert.equal(await client.send(Seller, "claimPayment()"), false);
  await expectSnapshot(client, "4 0 " + client.price + " 0 " + client.price);
  assert.equal(await client.relist(Seller), false);
  assert.equal(await client.withdraw(Seller), true);
  assert.equal(await client.withdraw(Seller), false);
  assert.equal(await client.relist(Seller), true);
  await expectSnapshot(client, "0 0 0 0 0");
}
