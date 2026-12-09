#include "../src/delivery.hpp"

#include <stdexcept>

namespace delivery {
namespace {
void expect(bool actual, bool expected, const std::string& action) {
    if (actual != expected) {
        throw std::runtime_error(action + (expected ? ": transaction reverted" : ": transaction succeeded"));
    }
}

void expectSnapshot(const Client& client, const std::string& expected) {
    const auto actual = client.snapshot();
    if (actual != expected) {
        throw std::runtime_error("Expected snapshot " + expected + ", got " + actual);
    }
}

void purchaseAndDeliver(Client& client) {
    client.deploy();
    expectSnapshot(client, "0 0 0 0 0");
    expect(client.order(Seller), false, "Seller orders own product");
    expect(client.order(Buyer, false), false, "Wrong payment");
    expectSnapshot(client, "0 0 0 0 0");
    expect(client.order(Buyer), true, "Order");
    expect(client.order(Outsider), false, "Second order");
    expect(client.markDelivered(Courier), false, "Delivery before confirmation");
    expectSnapshot(client, "1 " + price + " 0 0 " + price);
    expect(client.confirm(Buyer, Courier), false, "Buyer confirms");
    expect(client.confirm(Seller, Buyer), false, "Seller assigns buyer as courier");
    expect(client.confirm(Seller, Seller), false, "Seller assigns own address as courier");
    expectSnapshot(client, "1 " + price + " 0 0 " + price);
    expect(client.confirm(Seller, Courier), true, "Seller confirms");
    expect(client.confirm(Seller, Outsider), false, "Courier reassignment");
    expect(client.cancel(Buyer), false, "Late cancellation");
    expect(client.accept(Buyer), false, "Buyer accepts before delivery");
    expect(client.markDelivered(Outsider), false, "Outsider marks delivered");
    expectSnapshot(client, "2 " + price + " 0 0 " + price);
    expect(client.markDelivered(Courier), true, "Courier marks delivered");
    expect(client.markDelivered(Courier), false, "Courier marks delivered twice");
    expect(client.accept(Outsider), false, "Outsider accepts delivery");
    expectSnapshot(client, "3 " + price + " 0 0 " + price);
    expect(client.accept(Buyer), true, "Buyer accepts");
    expect(client.accept(Buyer), false, "Buyer accepts twice");
    expectSnapshot(client, "4 0 " + price + " 0 " + price);
    expect(client.withdraw(Outsider), false, "Outsider withdraws");
    expect(client.withdraw(Seller), true, "Seller withdraws");
    expect(client.withdraw(Seller), false, "Seller withdraws twice");
    expectSnapshot(client, "4 0 0 0 0");
}

void cancelAndRefund(Client& client) {
    client.deploy();
    expect(client.order(Buyer), true, "Order before cancellation");
    expect(client.cancel(Seller), false, "Seller cancels");
    expect(client.cancel(Outsider), false, "Outsider cancels");
    expectSnapshot(client, "1 " + price + " 0 0 " + price);
    expect(client.cancel(Buyer), true, "Buyer cancels");
    expect(client.cancel(Buyer), false, "Buyer cancels twice");
    expectSnapshot(client, "5 0 0 " + price + " " + price);
    expect(client.confirm(Seller, Courier), false, "Seller confirms cancelled order");
    expect(client.withdraw(Seller), false, "Seller withdraws refund");
    expect(client.withdraw(Buyer), true, "Buyer withdraws refund");
    expect(client.withdraw(Buyer), false, "Buyer withdraws twice");
    expectSnapshot(client, "5 0 0 0 0");
}
}

void runTests(Client& client) {
    purchaseAndDeliver(client);
    cancelAndRefund(client);
}
}
