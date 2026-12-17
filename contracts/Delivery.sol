// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

contract Delivery {
    enum State { Listed, Ordered, Confirmed, Delivered, Completed, Cancelled }

    address public immutable seller;
    string public product;
    uint256 public price;
    address public buyer;
    address public courier;
    State public state;
    uint256 public escrow;
    uint256 public deadline;
    uint256 public constant CONFIRMATION_WINDOW = 60 seconds;
    uint256 public constant RECEIPT_WINDOW = 60 seconds;
    uint256 public constant DELIVERY_WINDOW = 120 seconds;
    mapping(address => uint256) public credit;

    error Unauthorized();
    error WrongState();
    error InvalidInput();
    error NothingToWithdraw();
    error TransferFailed();

    event Listed(string product, uint256 price);
    event Ordered(address indexed buyer, uint256 amount);
    event Confirmed(address indexed courier);
    event Delivered();
    event Completed(address indexed seller, uint256 amount);
    event Cancelled(address indexed buyer, uint256 amount);
    event Withdrawn(address indexed recipient, uint256 amount);

    constructor(string memory product_, uint256 price_) {
        if (bytes(product_).length == 0 || price_ == 0) revert InvalidInput();
        seller = msg.sender;
        product = product_;
        price = price_;
        emit Listed(product_, price_);
    }

    modifier inState(State expected) {
        if (state != expected) revert WrongState();
        _;
    }

    function order() external payable inState(State.Listed) {
        if (msg.sender == seller) revert Unauthorized();
        if (msg.value != price) revert InvalidInput();
        buyer = msg.sender;
        escrow = msg.value;
        deadline = block.timestamp + CONFIRMATION_WINDOW;
        state = State.Ordered;
        emit Ordered(buyer, msg.value);
    }

    function confirm(address courier_) external inState(State.Ordered) {
        if (msg.sender != seller) revert Unauthorized();
        if (courier_ == address(0) || courier_ == seller || courier_ == buyer) revert InvalidInput();
        if (block.timestamp >= deadline) revert WrongState();
        deadline = block.timestamp + DELIVERY_WINDOW;
        courier = courier_;
        state = State.Confirmed;
        emit Confirmed(courier_);
    }

    function markDelivered() external inState(State.Confirmed) {
        if (msg.sender != courier) revert Unauthorized();
        if (block.timestamp >= deadline) revert WrongState();
        deadline = block.timestamp + RECEIPT_WINDOW;
        state = State.Delivered;
        emit Delivered();
    }

    function accept() external inState(State.Delivered) {
        if (msg.sender != buyer) revert Unauthorized();
        if (block.timestamp >= deadline) revert WrongState();
        completeOrder();
    }

    function claimPayment() external inState(State.Delivered) {
        if (msg.sender != seller) revert Unauthorized();
        if (block.timestamp < deadline) revert WrongState();
        completeOrder();
    }

    function completeOrder() private {
        deadline = 0;
        state = State.Completed;
        uint256 amount = escrow;
        escrow = 0;
        credit[seller] = amount;
        emit Completed(seller, amount);
    }

    function cancel() external inState(State.Ordered) {
        if (msg.sender != buyer) revert Unauthorized();
        refundBuyer();
    }

    // Anyone can close an overdue order. Only the buyer gets the credit.
    function expire() external {
        if (state != State.Ordered && state != State.Confirmed) revert WrongState();
        if (block.timestamp < deadline) revert WrongState();
        refundBuyer();
    }

    function refundBuyer() private {
        deadline = 0;
        state = State.Cancelled;
        uint256 amount = escrow;
        escrow = 0;
        credit[buyer] = amount;
        emit Cancelled(buyer, amount);
    }

    function relist() external {
        if (msg.sender != seller) revert Unauthorized();
        if (state != State.Completed && state != State.Cancelled) revert WrongState();
        if (credit[buyer] != 0 || credit[seller] != 0) revert WrongState();
        courier = address(0);
        buyer = address(0);
        state = State.Listed;
        emit Listed(product, price);
    }

    function withdraw() external {
        uint256 amount = credit[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        credit[msg.sender] = 0;
        emit Withdrawn(msg.sender, amount);
        (bool success,) = payable(msg.sender).call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
