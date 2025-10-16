// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Agent
 * @dev Base contract for autonomous AI agents with task execution and staking
 * @notice Agents can execute tasks, stake tokens, and interact with the swarm
 */
contract Agent is Ownable, ReentrancyGuard {
    // Agent metadata
    string public agentType; // e.g., "Executor", "Leader", "Specialist"
    uint256 public stakedAmount;
    uint256 public reputation;
    bool public isActive;

    // Task tracking
    uint256 public tasksCompleted;
    uint256 public tasksFailed;

    // Swarm coordination
    address public swarmCoordinator;
    address public parentAgent; // For hierarchical swarms

    // Events
    event TaskExecuted(address indexed executor, string task, bool success, uint256 timestamp);
    event AgentStaked(address indexed staker, uint256 amount, uint256 totalStaked);
    event AgentUnstaked(address indexed staker, uint256 amount, uint256 remaining);
    event ReputationUpdated(uint256 oldReputation, uint256 newReputation);
    event AgentActivated();
    event AgentDeactivated();
    event ParentAgentSet(address indexed parent);

    // Modifiers
    modifier onlyCoordinator() {
        require(msg.sender == swarmCoordinator, "Only coordinator can call");
        _;
    }

    modifier onlyActive() {
        require(isActive, "Agent is not active");
        _;
    }

    /**
     * @dev Constructor sets agent type and coordinator
     * @param _type Type of agent (Executor, Leader, etc.)
     * @param _coordinator Address of swarm coordinator
     */
    constructor(
        string memory _type,
        address _coordinator
    ) Ownable(msg.sender) {
        require(_coordinator != address(0), "Invalid coordinator address");
        agentType = _type;
        swarmCoordinator = _coordinator;
        isActive = true;
        reputation = 100; // Starting reputation

        emit AgentActivated();
    }

    /**
     * @dev Execute a task autonomously
     * @param task Task description/identifier
     * @return success Whether task was successful
     */
    function executeTask(string memory task)
        external
        onlyActive
        nonReentrant
        returns (bool success)
    {
        require(
            msg.sender == owner() || msg.sender == swarmCoordinator,
            "Unauthorized"
        );

        // Simple rule-based AI logic
        // In production, this would integrate with oracles for complex AI
        success = _processTask(task);

        if (success) {
            tasksCompleted++;
            _updateReputation(true);
        } else {
            tasksFailed++;
            _updateReputation(false);
        }

        emit TaskExecuted(msg.sender, task, success, block.timestamp);
    }

    /**
     * @dev Internal task processing logic
     * @param task Task to process
     * @return Whether task succeeded
     */
    function _processTask(string memory task) internal pure returns (bool) {
        // Simplified logic - in real implementation, call oracles or use ZKPs
        bytes32 taskHash = keccak256(abi.encodePacked(task));

        // Example: Tasks with even hash succeed
        // Replace with actual AI logic or oracle calls
        return uint256(taskHash) % 2 == 0;
    }

    /**
     * @dev Stake tokens to increase agent influence
     */
    function stake() external payable onlyActive {
        require(msg.value > 0, "Must stake positive amount");

        stakedAmount += msg.value;

        emit AgentStaked(msg.sender, msg.value, stakedAmount);
    }

    /**
     * @dev Unstake tokens
     * @param amount Amount to unstake
     */
    function unstake(uint256 amount) external onlyOwner nonReentrant {
        require(amount > 0 && amount <= stakedAmount, "Invalid unstake amount");

        stakedAmount -= amount;

        (bool sent, ) = payable(owner()).call{value: amount}("");
        require(sent, "Failed to send funds");

        emit AgentUnstaked(msg.sender, amount, stakedAmount);
    }

    /**
     * @dev Update agent reputation based on performance
     * @param success Whether the task was successful
     */
    function _updateReputation(bool success) internal {
        uint256 oldReputation = reputation;

        if (success) {
            // Increase reputation by 1%, max 1000
            reputation = reputation >= 1000 ? 1000 : reputation + (reputation / 100) + 1;
        } else {
            // Decrease reputation by 2%, min 0
            uint256 decrease = (reputation * 2) / 100;
            reputation = reputation > decrease ? reputation - decrease : 0;
        }

        emit ReputationUpdated(oldReputation, reputation);
    }

    /**
     * @dev Set parent agent for hierarchical swarms
     * @param _parent Address of parent agent
     */
    function setParentAgent(address _parent) external onlyCoordinator {
        require(_parent != address(this), "Cannot be own parent");
        parentAgent = _parent;
        emit ParentAgentSet(_parent);
    }

    /**
     * @dev Activate agent
     */
    function activate() external onlyOwner {
        require(!isActive, "Already active");
        isActive = true;
        emit AgentActivated();
    }

    /**
     * @dev Deactivate agent
     */
    function deactivate() external onlyOwner {
        require(isActive, "Already inactive");
        isActive = false;
        emit AgentDeactivated();
    }

    /**
     * @dev Get agent statistics
     */
    function getStats() external view returns (
        string memory _agentType,
        uint256 _stakedAmount,
        uint256 _reputation,
        uint256 _tasksCompleted,
        uint256 _tasksFailed,
        bool _isActive
    ) {
        return (
            agentType,
            stakedAmount,
            reputation,
            tasksCompleted,
            tasksFailed,
            isActive
        );
    }

    /**
     * @dev Calculate voting power (for governance)
     * @return Voting power based on stake and reputation
     */
    function getVotingPower() external view returns (uint256) {
        if (!isActive) return 0;

        // Voting power = sqrt(stakedAmount) * (reputation / 100)
        uint256 stakeWeight = sqrt(stakedAmount);
        return (stakeWeight * reputation) / 100;
    }

    /**
     * @dev Integer square root (Babylonian method)
     * @param y Input value
     * @return z Square root
     */
    function sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }

    /**
     * @dev Receive function to accept ETH
     */
    receive() external payable {
        stakedAmount += msg.value;
        emit AgentStaked(msg.sender, msg.value, stakedAmount);
    }
}
