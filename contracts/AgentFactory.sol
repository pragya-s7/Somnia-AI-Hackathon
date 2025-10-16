// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Agent.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AgentFactory
 * @dev Factory contract for deploying and managing AI agents
 * @notice Allows creation of agents with different types and configurations
 */
contract AgentFactory is Ownable, ReentrancyGuard {
    // Agent tracking
    address[] public agents;
    mapping(address => bool) public isAgent;
    mapping(address => address[]) public agentsByOwner;
    mapping(string => address[]) public agentsByType;

    // Configuration
    uint256 public creationFee;
    uint256 public minStakeAmount;
    address public swarmCoordinator;

    // Statistics
    uint256 public totalAgentsCreated;

    // Events
    event AgentCreated(
        address indexed agentAddress,
        address indexed owner,
        string agentType,
        uint256 timestamp
    );
    event CreationFeeUpdated(uint256 oldFee, uint256 newFee);
    event MinStakeUpdated(uint256 oldStake, uint256 newStake);
    event CoordinatorUpdated(address indexed oldCoordinator, address indexed newCoordinator);
    event FeesWithdrawn(address indexed recipient, uint256 amount);

    /**
     * @dev Constructor sets initial configuration
     * @param _creationFee Fee to create an agent
     * @param _minStakeAmount Minimum stake required
     * @param _coordinator Address of swarm coordinator
     */
    constructor(
        uint256 _creationFee,
        uint256 _minStakeAmount,
        address _coordinator
    ) Ownable(msg.sender) {
        require(_coordinator != address(0), "Invalid coordinator");
        creationFee = _creationFee;
        minStakeAmount = _minStakeAmount;
        swarmCoordinator = _coordinator;
    }

    /**
     * @dev Create a new agent
     * @param _agentType Type of agent to create
     * @return agentAddress Address of newly created agent
     */
    function createAgent(string memory _agentType)
        external
        payable
        nonReentrant
        returns (address agentAddress)
    {
        require(msg.value >= creationFee, "Insufficient creation fee");
        require(bytes(_agentType).length > 0, "Agent type required");

        // Deploy new agent contract
        Agent newAgent = new Agent(_agentType, swarmCoordinator);

        // Transfer ownership to caller
        newAgent.transferOwnership(msg.sender);

        agentAddress = address(newAgent);

        // Track agent
        agents.push(agentAddress);
        isAgent[agentAddress] = true;
        agentsByOwner[msg.sender].push(agentAddress);
        agentsByType[_agentType].push(agentAddress);

        totalAgentsCreated++;

        emit AgentCreated(agentAddress, msg.sender, _agentType, block.timestamp);

        // Refund excess payment
        if (msg.value > creationFee) {
            (bool sent, ) = payable(msg.sender).call{value: msg.value - creationFee}("");
            require(sent, "Refund failed");
        }
    }

    /**
     * @dev Create multiple agents in batch
     * @param _agentType Type of agents to create
     * @param _count Number of agents to create
     * @return agentAddresses Array of created agent addresses
     */
    function createAgentBatch(string memory _agentType, uint256 _count)
        external
        payable
        nonReentrant
        returns (address[] memory agentAddresses)
    {
        require(_count > 0 && _count <= 100, "Invalid count (1-100)");
        require(msg.value >= creationFee * _count, "Insufficient creation fee");

        agentAddresses = new address[](_count);

        for (uint256 i = 0; i < _count; i++) {
            Agent newAgent = new Agent(_agentType, swarmCoordinator);
            newAgent.transferOwnership(msg.sender);

            address agentAddress = address(newAgent);
            agentAddresses[i] = agentAddress;

            agents.push(agentAddress);
            isAgent[agentAddress] = true;
            agentsByOwner[msg.sender].push(agentAddress);
            agentsByType[_agentType].push(agentAddress);

            totalAgentsCreated++;

            emit AgentCreated(agentAddress, msg.sender, _agentType, block.timestamp);
        }

        // Refund excess payment
        uint256 totalFee = creationFee * _count;
        if (msg.value > totalFee) {
            (bool sent, ) = payable(msg.sender).call{value: msg.value - totalFee}("");
            require(sent, "Refund failed");
        }
    }

    /**
     * @dev Get all agents
     * @return Array of agent addresses
     */
    function getAllAgents() external view returns (address[] memory) {
        return agents;
    }

    /**
     * @dev Get agents by owner
     * @param _owner Owner address
     * @return Array of agent addresses
     */
    function getAgentsByOwner(address _owner) external view returns (address[] memory) {
        return agentsByOwner[_owner];
    }

    /**
     * @dev Get agents by type
     * @param _agentType Agent type
     * @return Array of agent addresses
     */
    function getAgentsByType(string memory _agentType) external view returns (address[] memory) {
        return agentsByType[_agentType];
    }

    /**
     * @dev Get total number of agents
     * @return Total agent count
     */
    function getAgentCount() external view returns (uint256) {
        return agents.length;
    }

    /**
     * @dev Get agent details
     * @param _agentAddress Agent address
     * @return exists Whether agent exists
     * @return agentType Type of agent
     * @return reputation Agent reputation
     * @return isActive Whether agent is active
     */
    function getAgentDetails(address _agentAddress)
        external
        view
        returns (
            bool exists,
            string memory agentType,
            uint256 reputation,
            bool isActive
        )
    {
        exists = isAgent[_agentAddress];
        if (exists) {
            Agent agent = Agent(payable(_agentAddress));
            (
                string memory _type,
                ,
                uint256 _reputation,
                ,
                ,
                bool _isActive
            ) = agent.getStats();
            agentType = _type;
            reputation = _reputation;
            isActive = _isActive;
        }
    }

    /**
     * @dev Update creation fee
     * @param _newFee New creation fee
     */
    function setCreationFee(uint256 _newFee) external onlyOwner {
        uint256 oldFee = creationFee;
        creationFee = _newFee;
        emit CreationFeeUpdated(oldFee, _newFee);
    }

    /**
     * @dev Update minimum stake amount
     * @param _newMinStake New minimum stake
     */
    function setMinStakeAmount(uint256 _newMinStake) external onlyOwner {
        uint256 oldStake = minStakeAmount;
        minStakeAmount = _newMinStake;
        emit MinStakeUpdated(oldStake, _newMinStake);
    }

    /**
     * @dev Update swarm coordinator address
     * @param _newCoordinator New coordinator address
     */
    function setSwarmCoordinator(address _newCoordinator) external onlyOwner {
        require(_newCoordinator != address(0), "Invalid coordinator");
        address oldCoordinator = swarmCoordinator;
        swarmCoordinator = _newCoordinator;
        emit CoordinatorUpdated(oldCoordinator, _newCoordinator);
    }

    /**
     * @dev Withdraw accumulated fees
     * @param _recipient Recipient address
     */
    function withdrawFees(address _recipient) external onlyOwner nonReentrant {
        require(_recipient != address(0), "Invalid recipient");
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");

        (bool sent, ) = payable(_recipient).call{value: balance}("");
        require(sent, "Withdrawal failed");

        emit FeesWithdrawn(_recipient, balance);
    }

    /**
     * @dev Get factory statistics
     * @return _totalAgents Total agents created
     * @return _creationFee Current creation fee
     * @return _minStake Minimum stake amount
     * @return _balance Contract balance
     */
    function getFactoryStats()
        external
        view
        returns (
            uint256 _totalAgents,
            uint256 _creationFee,
            uint256 _minStake,
            uint256 _balance
        )
    {
        return (
            totalAgentsCreated,
            creationFee,
            minStakeAmount,
            address(this).balance
        );
    }
}
