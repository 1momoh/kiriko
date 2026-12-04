// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// @title Kiriko job purse
/// @notice Holds one client payment, lets the operator pull a share to convert, and
///         releases each helper's payout only after a proof reference is recorded.
/// @dev The proof itself lives on Hedera (HCS). This contract records the topic and
///      sequence the operator checked before paying — it does not read Hedera itself.
contract KirikoJob {
    address public immutable operator;
    IERC20 public immutable clientToken;
    uint256 public immutable depositAmount;

    address public client;
    bool public deposited;

    mapping(address => bool) public released;

    event Deposited(address indexed client, uint256 amount);
    event SharePulledForSwap(uint256 amount, string reason);
    event PayoutReleased(
        address indexed helper,
        address indexed token,
        uint256 amount,
        string proofRef
    );

    error NotOperator();
    error AlreadyDeposited();
    error NotDeposited();
    error AlreadyReleased();
    error TransferFailed();
    error EmptyProof();

    modifier onlyOperator() {
        if (msg.sender != operator) revert NotOperator();
        _;
    }

    constructor(address token, uint256 amount) {
        operator = msg.sender;
        clientToken = IERC20(token);
        depositAmount = amount;
    }

    receive() external payable {}

    function deposit() external {
        if (deposited) revert AlreadyDeposited();
        if (!clientToken.transferFrom(msg.sender, address(this), depositAmount)) {
            revert TransferFailed();
        }
        client = msg.sender;
        deposited = true;
        emit Deposited(msg.sender, depositAmount);
    }

    function pullForSwap(uint256 amount, string calldata reason) external onlyOperator {
        if (!deposited) revert NotDeposited();
        if (!clientToken.transfer(operator, amount)) revert TransferFailed();
        emit SharePulledForSwap(amount, reason);
    }

    function release(
        address helper,
        address token,
        uint256 amount,
        string calldata proofRef
    ) external onlyOperator {
        if (!deposited) revert NotDeposited();
        if (released[helper]) revert AlreadyReleased();
        if (bytes(proofRef).length == 0) revert EmptyProof();
        released[helper] = true;
        if (!IERC20(token).transfer(helper, amount)) revert TransferFailed();
        emit PayoutReleased(helper, token, amount, proofRef);
    }

    function releaseEth(address helper, string calldata proofRef) external onlyOperator {
        if (!deposited) revert NotDeposited();
        if (released[helper]) revert AlreadyReleased();
        if (bytes(proofRef).length == 0) revert EmptyProof();
        released[helper] = true;
        uint256 amount = address(this).balance;
        (bool ok, ) = helper.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit PayoutReleased(helper, address(0), amount, proofRef);
    }
}
