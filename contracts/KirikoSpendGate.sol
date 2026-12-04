// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kiriko spend-gate
/// @notice Caps how much a helper may spend and lets the operator stop a helper at once.
///         A blocked or revoked attempt is recorded on-chain (the call succeeds, the spend does not).
contract KirikoSpendGate {
    address public immutable operator;

    struct Agent {
        uint256 cap;
        uint256 spent;
        bool revoked;
        bool exists;
    }

    mapping(address => Agent) public agents;

    event AgentRegistered(address indexed agent, uint256 cap);
    event Spent(address indexed agent, uint256 amount, uint256 spent, uint256 cap);
    event OverspendBlocked(address indexed agent, uint256 amount, uint256 remaining);
    event Revoked(address indexed agent);
    event SpendRejectedAfterRevoke(address indexed agent, uint256 amount);

    error NotOperator();
    error UnknownAgent();

    modifier onlyOperator() {
        if (msg.sender != operator) revert NotOperator();
        _;
    }

    constructor() {
        operator = msg.sender;
    }

    function register(address agent, uint256 cap) external onlyOperator {
        agents[agent] = Agent({cap: cap, spent: 0, revoked: false, exists: true});
        emit AgentRegistered(agent, cap);
    }

    function revoke(address agent) external onlyOperator {
        if (!agents[agent].exists) revert UnknownAgent();
        agents[agent].revoked = true;
        emit Revoked(agent);
    }

    /// @return allowed True if the spend was taken from the cap; false if it was blocked or revoked.
    function trySpend(address agent, uint256 amount) external onlyOperator returns (bool allowed) {
        Agent storage a = agents[agent];
        if (!a.exists) revert UnknownAgent();
        if (a.revoked) {
            emit SpendRejectedAfterRevoke(agent, amount);
            return false;
        }
        uint256 remaining = a.cap - a.spent;
        if (amount > remaining) {
            emit OverspendBlocked(agent, amount, remaining);
            return false;
        }
        a.spent += amount;
        emit Spent(agent, amount, a.spent, a.cap);
        return true;
    }
}
