#include "delivery.hpp"

#include <cstdio>
#include <iostream>
#include <regex>
#include <stdexcept>

namespace {
const std::string rpc = " --rpc-url http://127.0.0.1:8545";

std::string run(const std::string& command) {
#ifdef _WIN32
    FILE* pipe = _popen((command + " 2>&1").c_str(), "r");
#else
    FILE* pipe = popen((command + " 2>&1").c_str(), "r");
#endif
    if (!pipe) throw std::runtime_error("Cannot launch " + command);
    std::string output;
    char buffer[1024];
    while (std::fgets(buffer, sizeof buffer, pipe)) output += buffer;
#ifdef _WIN32
    const int status = _pclose(pipe);
#else
    const int status = pclose(pipe);
#endif
    if (status != 0) throw std::runtime_error(command + "\n" + output);
    const auto start = output.find_first_not_of(" \r\n\t");
    if (start == std::string::npos) return {};
    return output.substr(start, output.find_last_not_of(" \r\n\t") - start + 1);
}

std::string resultLine(const std::string& output, const std::string& pattern) {
    const std::regex line("^(" + pattern + ")\\r?$", std::regex::ECMAScript | std::regex::multiline);
    std::smatch match;
    if (!std::regex_search(output, match, line)) {
        throw std::runtime_error("Unexpected Foundry response:\n" + output);
    }
    return match[1].str();
}
}

namespace delivery {
Client::Client() {
    const auto output = run("cast rpc eth_accounts" + rpc);
    const std::regex address("0x[0-9a-fA-F]{40}");
    auto match = std::sregex_iterator(output.begin(), output.end(), address);
    for (auto& account : accounts) {
        if (match == std::sregex_iterator()) {
            throw std::runtime_error("Anvil must expose at least four accounts");
        }
        account = match->str();
        ++match;
    }
}

void Client::deploy() {
    const auto output = run("forge create contracts/Delivery.sol:Delivery --color never"
        + rpc + " --broadcast --unlocked --from " + accounts[Seller]
        + " --constructor-args " + product + " " + price);
    const std::regex address("Deployed to: (0x[0-9a-fA-F]{40})");
    std::smatch match;
    if (!std::regex_search(output, match, address)) {
        throw std::runtime_error("Deployment address missing\n" + output);
    }
    contract = match[1].str();
}

void Client::printDeployment() const {
    std::cout << "Product: " << product << "\nPrice (wei): " << price
              << "\nContract: " << contract << "\nSeller: " << accounts[Seller]
              << "\nBuyer: " << accounts[Buyer] << "\nCourier: " << accounts[Courier]
              << "\nOutsider: " << accounts[Outsider] << '\n';
}

std::string Client::read(const std::string& arguments) const {
    // Test amounts fit in an unsigned 64-bit integer.
    const auto output = run("cast call " + contract + " " + arguments + rpc);
    return std::to_string(std::stoull(resultLine(output, "0x[0-9a-fA-F]{64}"), nullptr, 16));
}

std::string Client::snapshot() const {
    return read("\"state()\"") + " " + read("\"escrow()\"") + " "
        + read("\"credit(address)\" " + accounts[Seller]) + " "
        + read("\"credit(address)\" " + accounts[Buyer]) + " "
        + resultLine(run("cast balance " + contract + rpc), "[0-9]+");
}

bool Client::send(Role role, const std::string& arguments) const {
    const auto hash = resultLine(run("cast send " + contract + " " + arguments + rpc
        + " --unlocked --from " + accounts[role] + " --gas-limit 500000 --async"), "0x[0-9a-fA-F]{64}");
    const auto receipt = run("cast receipt " + hash + rpc + " --json");
    const std::regex status("\"status\"\\s*:\\s*\"0x([01])\"");
    std::smatch match;
    if (!std::regex_search(receipt, match, status)) {
        throw std::runtime_error("Missing transaction status: " + receipt);
    }
    return match[1] == "1";
}

bool Client::order(Role role, bool exactPrice) const {
    return send(role, "\"order()\" --value " + (exactPrice ? price : "1"));
}

bool Client::confirm(Role role, Role courier) const {
    return send(role, "\"confirm(address)\" " + accounts[courier]);
}

bool Client::markDelivered(Role role) const { return send(role, "\"markDelivered()\""); }
bool Client::accept(Role role) const { return send(role, "\"accept()\""); }
bool Client::cancel(Role role) const { return send(role, "\"cancel()\""); }
bool Client::withdraw(Role role) const { return send(role, "\"withdraw()\""); }
}

int main(int argc, char* argv[]) {
    try {
        const std::string mode = argc == 2 ? argv[1] : "";
        if (mode == "serve") {
            delivery::serve();
            return 0;
        }
        if (mode != "deploy" && mode != "test") {
            throw std::runtime_error("Usage: delivery deploy|test|serve");
        }
        delivery::Client client;
        if (mode == "deploy") {
            client.deploy();
            client.printDeployment();
        } else {
            delivery::runTests(client);
            std::cout << "Passed purchase, delivery, cancellation, refund and access checks\n";
        }
        return 0;
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
        return 1;
    }
}
