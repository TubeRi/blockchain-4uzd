// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Delivery} from "../contracts/Delivery.sol";

interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function deal(address account, uint256 balance) external;
    function prank(address sender) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
}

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

contract WithdrawalTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    WithdrawalRecipient private recipient;
    Delivery private delivery;

    function setUp() public {
        recipient = new WithdrawalRecipient();
        delivery = recipient.delivery();
        address buyer = address(0xB0);
        address courier = address(0xC0);
        vm.deal(buyer, 1 ether);
        vm.prank(buyer);
        delivery.order{value: 1 ether}();
        recipient.confirm(courier);
        vm.prank(courier);
        delivery.markDelivered();
        vm.prank(buyer);
        delivery.accept();
    }

    function testWithdrawalEventPrecedesRecipientCallback() public {
        recipient.allowPayment();
        vm.recordLogs();
        recipient.withdraw();
        Vm.Log[] memory logs = vm.getRecordedLogs();
        require(logs.length == 2, "Expected two events");
        require(logs[0].emitter == address(delivery), "Withdrawal event must be first");
        require(logs[0].topics[0] == keccak256("Withdrawn(address,uint256)"), "Wrong withdrawal event");
        require(logs[1].emitter == address(recipient), "Expected recipient event second");
    }

    function testRejectedPaymentPreservesCreditAndCanBeRetried() public {
        (bool success, bytes memory reason) = address(recipient).call(abi.encodeCall(recipient.withdraw, ()));
        require(!success && bytes4(reason) == Delivery.TransferFailed.selector, "Expected TransferFailed");
        require(delivery.credit(address(recipient)) == 1 ether, "Credit must survive");
        require(address(delivery).balance == 1 ether, "Balance must survive");

        recipient.allowPayment();
        recipient.withdraw();
        require(delivery.credit(address(recipient)) == 0, "Credit must be cleared");
        require(address(recipient).balance == 1 ether, "Recipient must be paid once");
    }
}
