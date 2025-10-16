// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title IPFSStorage
 * @dev Contract for managing IPFS hashes for agent configurations and data
 * @notice Stores and retrieves IPFS content identifiers for off-chain data
 */
contract IPFSStorage is Ownable {
    // IPFS hash structure
    struct IPFSEntry {
        string hash;
        address owner;
        string dataType;
        uint256 timestamp;
        bool exists;
    }

    // State mappings
    mapping(bytes32 => IPFSEntry) public entries;
    mapping(address => bytes32[]) public entriesByOwner;
    mapping(string => bytes32[]) public entriesByType;

    uint256 public totalEntries;

    // Events
    event IPFSHashStored(
        bytes32 indexed entryId,
        address indexed owner,
        string hash,
        string dataType
    );
    event IPFSHashUpdated(
        bytes32 indexed entryId,
        string oldHash,
        string newHash
    );
    event IPFSHashRemoved(bytes32 indexed entryId);

    /**
     * @dev Constructor
     */
    constructor() Ownable(msg.sender) {}

    /**
     * @dev Store IPFS hash
     * @param _hash IPFS hash (CIDv0 or CIDv1)
     * @param _dataType Type of data (e.g., "agentConfig", "memory", "model")
     * @return entryId Entry identifier
     */
    function storeHash(string memory _hash, string memory _dataType)
        external
        returns (bytes32 entryId)
    {
        require(bytes(_hash).length > 0, "Hash required");
        require(bytes(_dataType).length > 0, "Data type required");

        entryId = keccak256(
            abi.encodePacked(msg.sender, _hash, block.timestamp, totalEntries)
        );

        require(!entries[entryId].exists, "Entry already exists");

        entries[entryId] = IPFSEntry({
            hash: _hash,
            owner: msg.sender,
            dataType: _dataType,
            timestamp: block.timestamp,
            exists: true
        });

        entriesByOwner[msg.sender].push(entryId);
        entriesByType[_dataType].push(entryId);

        totalEntries++;

        emit IPFSHashStored(entryId, msg.sender, _hash, _dataType);
    }

    /**
     * @dev Store agent configuration
     * @param _agentAddress Agent address
     * @param _configHash IPFS hash of configuration
     * @return entryId Entry identifier
     */
    function storeAgentConfig(address _agentAddress, string memory _configHash)
        external
        returns (bytes32 entryId)
    {
        require(_agentAddress != address(0), "Invalid agent address");

        bytes32 id = keccak256(
            abi.encodePacked("agentConfig", _agentAddress, block.timestamp)
        );

        entries[id] = IPFSEntry({
            hash: _configHash,
            owner: msg.sender,
            dataType: "agentConfig",
            timestamp: block.timestamp,
            exists: true
        });

        entriesByOwner[msg.sender].push(id);
        entriesByType["agentConfig"].push(id);

        totalEntries++;

        emit IPFSHashStored(id, msg.sender, _configHash, "agentConfig");

        return id;
    }

    /**
     * @dev Store swarm configuration
     * @param _swarmId Swarm ID
     * @param _configHash IPFS hash of swarm configuration
     * @return entryId Entry identifier
     */
    function storeSwarmConfig(uint256 _swarmId, string memory _configHash)
        external
        returns (bytes32 entryId)
    {
        bytes32 id = keccak256(
            abi.encodePacked("swarmConfig", _swarmId, block.timestamp)
        );

        entries[id] = IPFSEntry({
            hash: _configHash,
            owner: msg.sender,
            dataType: "swarmConfig",
            timestamp: block.timestamp,
            exists: true
        });

        entriesByOwner[msg.sender].push(id);
        entriesByType["swarmConfig"].push(id);

        totalEntries++;

        emit IPFSHashStored(id, msg.sender, _configHash, "swarmConfig");

        return id;
    }

    /**
     * @dev Store AI model reference
     * @param _modelHash IPFS hash of AI model
     * @param _modelType Type of model
     * @return entryId Entry identifier
     */
    function storeModelReference(
        string memory _modelHash,
        string memory _modelType
    ) external returns (bytes32 entryId) {
        bytes32 id = keccak256(
            abi.encodePacked("aiModel", _modelType, block.timestamp)
        );

        entries[id] = IPFSEntry({
            hash: _modelHash,
            owner: msg.sender,
            dataType: string(abi.encodePacked("aiModel:", _modelType)),
            timestamp: block.timestamp,
            exists: true
        });

        entriesByOwner[msg.sender].push(id);
        entriesByType["aiModel"].push(id);

        totalEntries++;

        emit IPFSHashStored(
            id,
            msg.sender,
            _modelHash,
            string(abi.encodePacked("aiModel:", _modelType))
        );

        return id;
    }

    /**
     * @dev Update IPFS hash
     * @param _entryId Entry identifier
     * @param _newHash New IPFS hash
     */
    function updateHash(bytes32 _entryId, string memory _newHash) external {
        require(entries[_entryId].exists, "Entry does not exist");
        require(entries[_entryId].owner == msg.sender, "Not entry owner");
        require(bytes(_newHash).length > 0, "Hash required");

        string memory oldHash = entries[_entryId].hash;
        entries[_entryId].hash = _newHash;
        entries[_entryId].timestamp = block.timestamp;

        emit IPFSHashUpdated(_entryId, oldHash, _newHash);
    }

    /**
     * @dev Remove IPFS hash entry
     * @param _entryId Entry identifier
     */
    function removeHash(bytes32 _entryId) external {
        require(entries[_entryId].exists, "Entry does not exist");
        require(entries[_entryId].owner == msg.sender, "Not entry owner");

        delete entries[_entryId];

        emit IPFSHashRemoved(_entryId);
    }

    /**
     * @dev Get IPFS hash
     * @param _entryId Entry identifier
     * @return hash IPFS hash
     * @return owner Entry owner
     * @return dataType Data type
     * @return timestamp Creation timestamp
     */
    function getHash(bytes32 _entryId)
        external
        view
        returns (
            string memory hash,
            address owner,
            string memory dataType,
            uint256 timestamp
        )
    {
        require(entries[_entryId].exists, "Entry does not exist");

        IPFSEntry storage entry = entries[_entryId];
        return (entry.hash, entry.owner, entry.dataType, entry.timestamp);
    }

    /**
     * @dev Get entries by owner
     * @param _owner Owner address
     * @return Array of entry IDs
     */
    function getEntriesByOwner(address _owner)
        external
        view
        returns (bytes32[] memory)
    {
        return entriesByOwner[_owner];
    }

    /**
     * @dev Get entries by data type
     * @param _dataType Data type
     * @return Array of entry IDs
     */
    function getEntriesByType(string memory _dataType)
        external
        view
        returns (bytes32[] memory)
    {
        return entriesByType[_dataType];
    }

    /**
     * @dev Check if entry exists
     * @param _entryId Entry identifier
     * @return Whether entry exists
     */
    function entryExists(bytes32 _entryId) external view returns (bool) {
        return entries[_entryId].exists;
    }

    /**
     * @dev Batch store hashes
     * @param _hashes Array of IPFS hashes
     * @param _dataTypes Array of data types
     * @return entryIds Array of entry identifiers
     */
    function batchStoreHashes(
        string[] memory _hashes,
        string[] memory _dataTypes
    ) external returns (bytes32[] memory entryIds) {
        require(_hashes.length == _dataTypes.length, "Length mismatch");
        require(_hashes.length <= 50, "Batch too large");

        entryIds = new bytes32[](_hashes.length);

        for (uint256 i = 0; i < _hashes.length; i++) {
            bytes32 id = keccak256(
                abi.encodePacked(
                    msg.sender,
                    _hashes[i],
                    block.timestamp,
                    totalEntries
                )
            );

            entries[id] = IPFSEntry({
                hash: _hashes[i],
                owner: msg.sender,
                dataType: _dataTypes[i],
                timestamp: block.timestamp,
                exists: true
            });

            entriesByOwner[msg.sender].push(id);
            entriesByType[_dataTypes[i]].push(id);

            entryIds[i] = id;
            totalEntries++;

            emit IPFSHashStored(id, msg.sender, _hashes[i], _dataTypes[i]);
        }

        return entryIds;
    }

    /**
     * @dev Get total storage statistics
     * @return _totalEntries Total number of entries
     */
    function getStats() external view returns (uint256 _totalEntries) {
        return totalEntries;
    }
}
