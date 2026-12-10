// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Delivery} from "../contracts/Delivery.sol";

contract WithdrawalRecipient {
    Delivery public immutable delivery = new Delivery("Backpack", 1 ether);
    bool public rejectsPayment = true;

    event PaymentReceived();

    function confirm(address courier) external {
        delivery.confirm(courier);
    }

    function allowPayment() external {
        rejectsPayment = false;
    }

    function withdraw() external {
        delivery.withdraw();
    }

    receive() external payable {
        require(!rejectsPayment, "Payment rejected");
        emit PaymentReceived();
    }
}
