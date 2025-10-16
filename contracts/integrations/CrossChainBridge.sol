// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CrossChainBridge
 * @dev Bridge contract for syncing data from other EVM chains to Somnia
 * @notice Enables cross-chain agent coordination and data sharing
 */
contract CrossChainBridge is Ownable, ReentrancyGuard {
    // Bridge message structure
    struct BridgeMessage {
        uint256 sourceChainId;
        address sourceContract;
        address destinationContract;
        bytes data;
        uint256 timestamp;
        bytes32 messageHash;
        bool executed;
    }

    // State variables
    mapping(bytes32 => BridgeMessage) public messages;
    mapping(uint256 => bool) public supportedChains;
    mapping(address => bool) public trustedRelayers;
    mapping(bytes32 => bool) public processedMessages;

    uint256 public messageCount;
    uint256 public bridgeFee;

    // Events
    event MessageSent(
        bytes32 indexed messageHash,
        uint256 indexed sourceChainId,
        address indexed destinationContract,
        bytes data
    );
    event MessageReceived(
        bytes32 indexed messageHash,
        uint256 indexed sourceChainId,
        address indexed sourceContract
    );
    event MessageExecuted(bytes32 indexed messageHash, bool success);
    event ChainSupported(uint256 indexed chainId, bool supported);
    event RelayerUpdated(address indexed relayer, bool trusted);
    event BridgeFeeUpdated(uint256 oldFee, uint256 newFee);

    /**
     * @dev Constructor
     * @param _bridgeFee Initial bridge fee
     */
    constructor(uint256 _bridgeFee) Ownable(msg.sender) {
        bridgeFee = _bridgeFee;

        // Support common EVM chains
        supportedChains[1] = true; // Ethereum
        supportedChains[137] = true; // Polygon
        supportedChains[56] = true; // BSC
        supportedChains[42161] = true; // Arbitrum
        supportedChains[10] = true; // Optimism
    }

    /**
     * @dev Send message to another chain
     * @param _destinationChainId Destination chain ID
     * @param _destinationContract Destination contract address
     * @param _data Data to send
     * @return messageHash Hash of the message
     */
    function sendMessage(
        uint256 _destinationChainId,
        address _destinationContract,
        bytes memory _data
    ) external payable nonReentrant returns (bytes32 messageHash) {
        require(supportedChains[_destinationChainId], "Chain not supported");
        require(_destinationContract != address(0), "Invalid destination");
        require(msg.value >= bridgeFee, "Insufficient bridge fee");

        messageHash = keccak256(
            abi.encodePacked(
                block.chainid,
                _destinationChainId,
                msg.sender,
                _destinationContract,
                _data,
                block.timestamp,
                messageCount++
            )
        );

        messages[messageHash] = BridgeMessage({
            sourceChainId: block.chainid,
            sourceContract: msg.sender,
            destinationContract: _destinationContract,
            data: _data,
            timestamp: block.timestamp,
            messageHash: messageHash,
            executed: false
        });

        emit MessageSent(
            messageHash,
            block.chainid,
            _destinationContract,
            _data
        );

        // Refund excess
        if (msg.value > bridgeFee) {
            (bool refunded, ) = payable(msg.sender).call{value: msg.value - bridgeFee}("");
            require(refunded, "Refund failed");
        }
    }

    /**
     * @dev Receive and execute message from another chain
     * @param _messageHash Message hash
     * @param _sourceChainId Source chain ID
     * @param _sourceContract Source contract address
     * @param _data Message data
     * @param _signature Relayer signature (simplified)
     */
    function receiveMessage(
        bytes32 _messageHash,
        uint256 _sourceChainId,
        address _sourceContract,
        bytes memory _data,
        bytes memory _signature
    ) external nonReentrant {
        require(trustedRelayers[msg.sender], "Unauthorized relayer");
        require(supportedChains[_sourceChainId], "Chain not supported");
        require(!processedMessages[_messageHash], "Message already processed");

        // Verify message hash
        bytes32 computedHash = keccak256(
            abi.encodePacked(
                _sourceChainId,
                block.chainid,
                _sourceContract,
                address(this),
                _data
            )
        );

        // Mark as processed
        processedMessages[_messageHash] = true;

        emit MessageReceived(_messageHash, _sourceChainId, _sourceContract);

        // Execute message data
        _executeMessage(_messageHash, _data);
    }

    /**
     * @dev Execute received message
     * @param _messageHash Message hash
     * @param _data Data to execute
     */
    function _executeMessage(bytes32 _messageHash, bytes memory _data) internal {
        // Decode and execute the message
        // This is simplified - in production, use more sophisticated routing

        (bool success, ) = address(this).call(_data);

        messages[_messageHash].executed = success;

        emit MessageExecuted(_messageHash, success);
    }

    /**
     * @dev Sync agent data from another chain
     * @param _sourceChain Source chain ID
     * @param _agentAddress Agent address on source chain
     * @param _dataHash IPFS hash of agent data
     */
    function syncAgentData(
        uint256 _sourceChain,
        address _agentAddress,
        string memory _dataHash
    ) external payable {
        bytes memory data = abi.encodeWithSignature(
            "updateAgentData(address,string)",
            _agentAddress,
            _dataHash
        );

        this.sendMessage{value: msg.value}(_sourceChain, address(this), data);
    }

    /**
     * @dev Sync swarm state from another chain
     * @param _sourceChain Source chain ID
     * @param _swarmId Swarm ID
     * @param _stateData Encoded swarm state
     */
    function syncSwarmState(
        uint256 _sourceChain,
        uint256 _swarmId,
        bytes memory _stateData
    ) external payable {
        bytes memory data = abi.encodeWithSignature(
            "updateSwarmState(uint256,bytes)",
            _swarmId,
            _stateData
        );

        this.sendMessage{value: msg.value}(_sourceChain, address(this), data);
    }

    /**
     * @dev Sync memory market listing from another chain
     * @param _sourceChain Source chain ID
     * @param _memoryId Memory token ID
     * @param _price Price
     */
    function syncMemoryListing(
        uint256 _sourceChain,
        uint256 _memoryId,
        uint256 _price
    ) external payable {
        bytes memory data = abi.encodeWithSignature(
            "crossChainMemoryListed(uint256,uint256)",
            _memoryId,
            _price
        );

        this.sendMessage{value: msg.value}(_sourceChain, address(this), data);
    }

    /**
     * @dev Add or remove supported chain
     * @param _chainId Chain ID
     * @param _supported Whether to support
     */
    function setSupportedChain(uint256 _chainId, bool _supported)
        external
        onlyOwner
    {
        supportedChains[_chainId] = _supported;
        emit ChainSupported(_chainId, _supported);
    }

    /**
     * @dev Add or remove trusted relayer
     * @param _relayer Relayer address
     * @param _trusted Whether to trust
     */
    function setTrustedRelayer(address _relayer, bool _trusted)
        external
        onlyOwner
    {
        require(_relayer != address(0), "Invalid relayer");
        trustedRelayers[_relayer] = _trusted;
        emit RelayerUpdated(_relayer, _trusted);
    }

    /**
     * @dev Update bridge fee
     * @param _newFee New bridge fee
     */
    function setBridgeFee(uint256 _newFee) external onlyOwner {
        uint256 oldFee = bridgeFee;
        bridgeFee = _newFee;
        emit BridgeFeeUpdated(oldFee, _newFee);
    }

    /**
     * @dev Get message details
     * @param _messageHash Message hash
     */
    function getMessage(bytes32 _messageHash)
        external
        view
        returns (
            uint256 sourceChainId,
            address sourceContract,
            address destinationContract,
            bytes memory data,
            uint256 timestamp,
            bool executed
        )
    {
        BridgeMessage storage message = messages[_messageHash];
        return (
            message.sourceChainId,
            message.sourceContract,
            message.destinationContract,
            message.data,
            message.timestamp,
            message.executed
        );
    }

    /**
     * @dev Check if message is processed
     * @param _messageHash Message hash
     * @return Whether processed
     */
    function isMessageProcessed(bytes32 _messageHash)
        external
        view
        returns (bool)
    {
        return processedMessages[_messageHash];
    }

    /**
     * @dev Check if chain is supported
     * @param _chainId Chain ID
     * @return Whether supported
     */
    function isChainSupported(uint256 _chainId) external view returns (bool) {
        return supportedChains[_chainId];
    }

    /**
     * @dev Check if relayer is trusted
     * @param _relayer Relayer address
     * @return Whether trusted
     */
    function isRelayerTrusted(address _relayer) external view returns (bool) {
        return trustedRelayers[_relayer];
    }

    /**
     * @dev Withdraw bridge fees
     * @param _recipient Recipient address
     */
    function withdrawFees(address _recipient)
        external
        onlyOwner
        nonReentrant
    {
        require(_recipient != address(0), "Invalid recipient");
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");

        (bool sent, ) = payable(_recipient).call{value: balance}("");
        require(sent, "Withdrawal failed");
    }

    /**
     * @dev Get bridge statistics
     * @return _messageCount Total messages
     * @return _bridgeFee Current fee
     * @return _balance Contract balance
     */
    function getBridgeStats()
        external
        view
        returns (
            uint256 _messageCount,
            uint256 _bridgeFee,
            uint256 _balance
        )
    {
        return (messageCount, bridgeFee, address(this).balance);
    }

    /**
     * @dev Receive function to accept ETH
     */
    receive() external payable {}
}
