// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title OracleConsumer
 * @dev Simple oracle consumer for fetching external AI/data for agents
 * @notice Allows agents to request and receive off-chain AI computations
 * NOTE: This is a simplified version. For production, integrate with Chainlink or other oracle networks
 */
contract OracleConsumer is Ownable {
    // Oracle configuration
    uint256 public oracleFee;
    address public oracle;

    // Request tracking
    struct OracleRequest {
        address requester;
        string requestType;
        bytes params;
        uint256 timestamp;
        bool fulfilled;
    }

    mapping(bytes32 => OracleRequest) public requests;
    mapping(bytes32 => uint256) public responses; // requestId => response value
    mapping(address => bytes32[]) public agentRequests;

    uint256 public totalRequests;
    uint256 public totalFulfilled;
    uint256 private requestNonce;

    // Events
    event AIOutputRequested(
        bytes32 indexed requestId,
        address indexed requester,
        string requestType
    );
    event AIOutputReceived(
        bytes32 indexed requestId,
        uint256 response
    );
    event OracleFeeUpdated(uint256 oldFee, uint256 newFee);
    event OracleAddressUpdated(address indexed oldOracle, address indexed newOracle);

    /**
     * @dev Constructor
     * @param _oracle Oracle address
     * @param _fee Oracle fee
     */
    constructor(
        address _oracle,
        uint256 _fee
    ) Ownable(msg.sender) {
        require(_oracle != address(0), "Invalid oracle address");
        oracle = _oracle;
        oracleFee = _fee;
    }

    /**
     * @dev Request AI output from oracle
     * @param _requestType Type of AI request (e.g., "getYieldPrediction")
     * @param _params Encoded parameters
     * @return requestId Request ID
     */
    function requestAIOutput(
        string memory _requestType,
        bytes memory _params
    ) external payable returns (bytes32 requestId) {
        require(bytes(_requestType).length > 0, "Request type required");
        require(msg.value >= oracleFee, "Insufficient oracle fee");

        // Generate request ID
        requestId = keccak256(
            abi.encodePacked(
                msg.sender,
                _requestType,
                _params,
                block.timestamp,
                requestNonce++
            )
        );

        // Track request
        requests[requestId] = OracleRequest({
            requester: msg.sender,
            requestType: _requestType,
            params: _params,
            timestamp: block.timestamp,
            fulfilled: false
        });

        agentRequests[msg.sender].push(requestId);
        totalRequests++;

        emit AIOutputRequested(requestId, msg.sender, _requestType);

        // Refund excess
        if (msg.value > oracleFee) {
            (bool sent, ) = payable(msg.sender).call{value: msg.value - oracleFee}("");
            require(sent, "Refund failed");
        }
    }

    /**
     * @dev Fulfill oracle request (called by oracle)
     * @param _requestId Request ID
     * @param _response Response value
     */
    function fulfillAIOutput(
        bytes32 _requestId,
        uint256 _response
    ) external {
        require(msg.sender == oracle, "Only oracle can fulfill");
        require(!requests[_requestId].fulfilled, "Request already fulfilled");

        requests[_requestId].fulfilled = true;
        responses[_requestId] = _response;
        totalFulfilled++;

        emit AIOutputReceived(_requestId, _response);
    }

    /**
     * @dev Get response for a request
     * @param _requestId Request ID
     * @return response Response value
     * @return fulfilled Whether request was fulfilled
     */
    function getResponse(bytes32 _requestId)
        external
        view
        returns (uint256 response, bool fulfilled)
    {
        return (responses[_requestId], requests[_requestId].fulfilled);
    }

    /**
     * @dev Get all requests by agent
     * @param _agent Agent address
     * @return Array of request IDs
     */
    function getAgentRequests(address _agent)
        external
        view
        returns (bytes32[] memory)
    {
        return agentRequests[_agent];
    }

    /**
     * @dev Request yield prediction for DeFi
     * @param _poolAddress Pool address
     * @param _amount Amount to analyze
     * @return requestId Request ID
     */
    function requestYieldPrediction(
        address _poolAddress,
        uint256 _amount
    ) external payable returns (bytes32 requestId) {
        bytes memory params = abi.encode(_poolAddress, _amount);
        return this.requestAIOutput{value: msg.value}("getYieldPrediction", params);
    }

    /**
     * @dev Request arbitrage opportunity analysis
     * @param _tokenA Token A address
     * @param _tokenB Token B address
     * @return requestId Request ID
     */
    function requestArbitrageAnalysis(
        address _tokenA,
        address _tokenB
    ) external payable returns (bytes32 requestId) {
        bytes memory params = abi.encode(_tokenA, _tokenB);
        return this.requestAIOutput{value: msg.value}("getArbitrageOpportunity", params);
    }

    /**
     * @dev Request sentiment analysis
     * @param _topic Topic to analyze
     * @return requestId Request ID
     */
    function requestSentimentAnalysis(
        string memory _topic
    ) external payable returns (bytes32 requestId) {
        bytes memory params = abi.encode(_topic);
        return this.requestAIOutput{value: msg.value}("getSentimentScore", params);
    }

    /**
     * @dev Update oracle fee
     * @param _newFee New fee amount
     */
    function setOracleFee(uint256 _newFee) external onlyOwner {
        uint256 oldFee = oracleFee;
        oracleFee = _newFee;
        emit OracleFeeUpdated(oldFee, _newFee);
    }

    /**
     * @dev Update oracle address
     * @param _newOracle New oracle address
     */
    function setOracle(address _newOracle) external onlyOwner {
        require(_newOracle != address(0), "Invalid oracle address");
        address oldOracle = oracle;
        oracle = _newOracle;
        emit OracleAddressUpdated(oldOracle, _newOracle);
    }

    /**
     * @dev Withdraw accumulated fees
     * @param _to Recipient address
     */
    function withdrawFees(address _to) external onlyOwner {
        require(_to != address(0), "Invalid recipient");
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");

        (bool sent, ) = payable(_to).call{value: balance}("");
        require(sent, "Withdrawal failed");
    }

    /**
     * @dev Get oracle statistics
     * @return _totalRequests Total requests made
     * @return _totalFulfilled Total fulfilled requests
     * @return _oracleFee Current oracle fee
     */
    function getOracleStats()
        external
        view
        returns (
            uint256 _totalRequests,
            uint256 _totalFulfilled,
            uint256 _oracleFee
        )
    {
        return (totalRequests, totalFulfilled, oracleFee);
    }
}
