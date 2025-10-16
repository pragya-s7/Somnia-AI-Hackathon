// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Agent.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SwarmCoordinator
 * @dev Manages swarm hierarchies, task delegation, and quadratic voting governance
 * @notice Central coordination contract for agent swarms
 */
contract SwarmCoordinator is Ownable, ReentrancyGuard {
    // Proposal structure
    struct Proposal {
        uint256 id;
        address proposer;
        string description;
        string taskType;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 createdAt;
        uint256 deadline;
        bool executed;
        bool passed;
        mapping(address => bool) hasVoted;
        mapping(address => uint256) voteWeight;
    }

    // Swarm structure
    struct Swarm {
        uint256 id;
        address leader;
        address[] members;
        string swarmType;
        bool isActive;
        uint256 createdAt;
    }

    // State variables
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => Swarm) public swarms;
    mapping(address => uint256) public agentToSwarm;
    mapping(address => bool) public isRegisteredAgent;

    uint256 public proposalCount;
    uint256 public swarmCount;
    uint256 public votingPeriod = 3 days;
    uint256 public quorumPercentage = 30; // 30% quorum required

    address public agentFactory;

    // Events
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        string description,
        uint256 deadline
    );
    event VoteCast(
        uint256 indexed proposalId,
        address indexed voter,
        bool support,
        uint256 weight
    );
    event ProposalExecuted(uint256 indexed proposalId, bool passed);
    event SwarmCreated(uint256 indexed swarmId, address indexed leader, string swarmType);
    event AgentAddedToSwarm(uint256 indexed swarmId, address indexed agent);
    event AgentRemovedFromSwarm(uint256 indexed swarmId, address indexed agent);
    event LeaderChanged(uint256 indexed swarmId, address indexed oldLeader, address indexed newLeader);
    event TaskDelegated(uint256 indexed swarmId, address indexed from, address indexed to, string task);

    /**
     * @dev Constructor
     * @param _agentFactory Address of agent factory
     */
    constructor(address _agentFactory) Ownable(msg.sender) {
        require(_agentFactory != address(0), "Invalid factory address");
        agentFactory = _agentFactory;
    }

    /**
     * @dev Register an agent with the coordinator
     * @param _agent Agent address to register
     */
    function registerAgent(address _agent) external {
        require(_agent != address(0), "Invalid agent address");
        require(!isRegisteredAgent[_agent], "Agent already registered");

        isRegisteredAgent[_agent] = true;
    }

    /**
     * @dev Create a new swarm
     * @param _leader Leader agent address
     * @param _swarmType Type of swarm
     * @return swarmId ID of created swarm
     */
    function createSwarm(address _leader, string memory _swarmType)
        external
        returns (uint256 swarmId)
    {
        require(isRegisteredAgent[_leader], "Leader not registered");
        require(agentToSwarm[_leader] == 0, "Leader already in swarm");

        swarmId = ++swarmCount;

        Swarm storage newSwarm = swarms[swarmId];
        newSwarm.id = swarmId;
        newSwarm.leader = _leader;
        newSwarm.swarmType = _swarmType;
        newSwarm.isActive = true;
        newSwarm.createdAt = block.timestamp;
        newSwarm.members.push(_leader);

        agentToSwarm[_leader] = swarmId;

        emit SwarmCreated(swarmId, _leader, _swarmType);
    }

    /**
     * @dev Add agent to swarm
     * @param _swarmId Swarm ID
     * @param _agent Agent address
     */
    function addAgentToSwarm(uint256 _swarmId, address payable _agent) external {
        require(_swarmId > 0 && _swarmId <= swarmCount, "Invalid swarm ID");
        require(isRegisteredAgent[_agent], "Agent not registered");
        require(agentToSwarm[_agent] == 0, "Agent already in swarm");

        Swarm storage swarm = swarms[_swarmId];
        require(swarm.isActive, "Swarm not active");
        require(msg.sender == swarm.leader, "Only leader can add agents");

        swarm.members.push(_agent);
        agentToSwarm[_agent] = _swarmId;

        // Set parent agent for hierarchy
        Agent(_agent).setParentAgent(swarm.leader);

        emit AgentAddedToSwarm(_swarmId, _agent);
    }

    /**
     * @dev Remove agent from swarm
     * @param _swarmId Swarm ID
     * @param _agent Agent address
     */
    function removeAgentFromSwarm(uint256 _swarmId, address _agent) external {
        require(_swarmId > 0 && _swarmId <= swarmCount, "Invalid swarm ID");

        Swarm storage swarm = swarms[_swarmId];
        require(msg.sender == swarm.leader, "Only leader can remove agents");
        require(_agent != swarm.leader, "Cannot remove leader");
        require(agentToSwarm[_agent] == _swarmId, "Agent not in this swarm");

        // Remove from members array
        address[] storage members = swarm.members;
        for (uint256 i = 0; i < members.length; i++) {
            if (members[i] == _agent) {
                members[i] = members[members.length - 1];
                members.pop();
                break;
            }
        }

        agentToSwarm[_agent] = 0;

        emit AgentRemovedFromSwarm(_swarmId, _agent);
    }

    /**
     * @dev Create a governance proposal
     * @param _description Proposal description
     * @param _taskType Type of task
     * @return proposalId ID of created proposal
     */
    function createProposal(string memory _description, string memory _taskType)
        external
        returns (uint256 proposalId)
    {
        require(isRegisteredAgent[msg.sender], "Only registered agents can propose");

        proposalId = ++proposalCount;

        Proposal storage newProposal = proposals[proposalId];
        newProposal.id = proposalId;
        newProposal.proposer = msg.sender;
        newProposal.description = _description;
        newProposal.taskType = _taskType;
        newProposal.createdAt = block.timestamp;
        newProposal.deadline = block.timestamp + votingPeriod;
        newProposal.executed = false;
        newProposal.passed = false;

        emit ProposalCreated(proposalId, msg.sender, _description, newProposal.deadline);
    }

    /**
     * @dev Vote on a proposal with quadratic voting
     * @param _proposalId Proposal ID
     * @param _support True for yes, false for no
     */
    function vote(uint256 _proposalId, bool _support) external nonReentrant {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal ID");
        require(isRegisteredAgent[msg.sender], "Only registered agents can vote");

        Proposal storage proposal = proposals[_proposalId];
        require(block.timestamp < proposal.deadline, "Voting period ended");
        require(!proposal.hasVoted[msg.sender], "Already voted");
        require(!proposal.executed, "Proposal already executed");

        // Calculate quadratic voting weight: sqrt(stakedAmount) * (reputation / 100)
        Agent agent = Agent(payable(msg.sender));
        uint256 votingPower = agent.getVotingPower();

        require(votingPower > 0, "No voting power");

        proposal.hasVoted[msg.sender] = true;
        proposal.voteWeight[msg.sender] = votingPower;

        if (_support) {
            proposal.votesFor += votingPower;
        } else {
            proposal.votesAgainst += votingPower;
        }

        emit VoteCast(_proposalId, msg.sender, _support, votingPower);
    }

    /**
     * @dev Execute a proposal after voting period
     * @param _proposalId Proposal ID
     */
    function executeProposal(uint256 _proposalId) external nonReentrant {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal ID");

        Proposal storage proposal = proposals[_proposalId];
        require(block.timestamp >= proposal.deadline, "Voting period not ended");
        require(!proposal.executed, "Proposal already executed");

        uint256 totalVotes = proposal.votesFor + proposal.votesAgainst;
        uint256 totalPower = _getTotalVotingPower();

        // Check quorum
        bool quorumReached = (totalVotes * 100) / totalPower >= quorumPercentage;

        // Check if passed
        proposal.passed = quorumReached && proposal.votesFor > proposal.votesAgainst;
        proposal.executed = true;

        emit ProposalExecuted(_proposalId, proposal.passed);
    }

    /**
     * @dev Delegate task from one agent to another
     * @param _swarmId Swarm ID
     * @param _fromAgent Agent delegating task
     * @param _toAgent Agent receiving task
     * @param _task Task description
     */
    function delegateTask(
        uint256 _swarmId,
        address _fromAgent,
        address payable _toAgent,
        string memory _task
    ) external {
        require(_swarmId > 0 && _swarmId <= swarmCount, "Invalid swarm ID");

        Swarm storage swarm = swarms[_swarmId];
        require(swarm.isActive, "Swarm not active");
        require(
            msg.sender == swarm.leader || msg.sender == _fromAgent,
            "Unauthorized delegation"
        );
        require(agentToSwarm[_toAgent] == _swarmId, "Target agent not in swarm");

        emit TaskDelegated(_swarmId, _fromAgent, _toAgent, _task);

        // Execute task on target agent
        Agent(_toAgent).executeTask(_task);
    }

    /**
     * @dev Get swarm members
     * @param _swarmId Swarm ID
     * @return Array of member addresses
     */
    function getSwarmMembers(uint256 _swarmId) external view returns (address[] memory) {
        require(_swarmId > 0 && _swarmId <= swarmCount, "Invalid swarm ID");
        return swarms[_swarmId].members;
    }

    /**
     * @dev Get proposal details
     * @param _proposalId Proposal ID
     */
    function getProposalDetails(uint256 _proposalId)
        external
        view
        returns (
            address proposer,
            string memory description,
            uint256 votesFor,
            uint256 votesAgainst,
            uint256 deadline,
            bool executed,
            bool passed
        )
    {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal ID");
        Proposal storage proposal = proposals[_proposalId];

        return (
            proposal.proposer,
            proposal.description,
            proposal.votesFor,
            proposal.votesAgainst,
            proposal.deadline,
            proposal.executed,
            proposal.passed
        );
    }

    /**
     * @dev Check if address has voted on proposal
     * @param _proposalId Proposal ID
     * @param _voter Voter address
     * @return Whether voted
     */
    function hasVoted(uint256 _proposalId, address _voter) external view returns (bool) {
        return proposals[_proposalId].hasVoted[_voter];
    }

    /**
     * @dev Set voting period
     * @param _newPeriod New voting period in seconds
     */
    function setVotingPeriod(uint256 _newPeriod) external onlyOwner {
        require(_newPeriod >= 1 hours, "Period too short");
        votingPeriod = _newPeriod;
    }

    /**
     * @dev Set quorum percentage
     * @param _newQuorum New quorum percentage (0-100)
     */
    function setQuorumPercentage(uint256 _newQuorum) external onlyOwner {
        require(_newQuorum > 0 && _newQuorum <= 100, "Invalid quorum");
        quorumPercentage = _newQuorum;
    }

    /**
     * @dev Calculate total voting power across all registered agents
     * @return Total voting power
     */
    function _getTotalVotingPower() internal view returns (uint256) {
        // In production, maintain a cached value updated on agent registration
        // For simplicity, returning a constant minimum
        return 1000; // Placeholder
    }
}
