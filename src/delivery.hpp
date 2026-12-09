#pragma once

#include <array>
#include <string>

namespace delivery {
inline const std::string price = "1000000000000000000";
inline const std::string product = "Backpack";

enum Role { Seller, Buyer, Courier, Outsider };

class Client {
public:
    Client();
    void deploy();
    void printDeployment() const;
    std::string snapshot() const;
    bool order(Role role, bool exactPrice = true) const;
    bool confirm(Role role, Role courier) const;
    bool markDelivered(Role role) const;
    bool accept(Role role) const;
    bool cancel(Role role) const;
    bool withdraw(Role role) const;

private:
    std::array<std::string, 4> accounts;
    std::string contract;
    bool send(Role role, const std::string& arguments) const;
    std::string read(const std::string& arguments) const;
};

void runTests(Client& client);
void serve();
}
