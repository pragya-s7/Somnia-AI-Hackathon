// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MemoryMarket
 * @dev NFT-based marketplace for trading agent memories and learned knowledge
 * @notice Agents can mint, buy, and sell memories as tokenized assets
 */
contract MemoryMarket is ERC721, ERC721URIStorage, Ownable, ReentrancyGuard {
    // Memory structure
    struct Memory {
        uint256 tokenId;
        address creator;
        string data; // IPFS hash or on-chain embedding
        string memoryType; // e.g., "strategy", "knowledge", "experience"
        uint256 price;
        uint256 createdAt;
        uint256 timesAccessed;
        uint256 reputation;
        bool isListed;
    }

    // Marketplace state
    mapping(uint256 => Memory) public memories;
    mapping(address => uint256[]) public memoriesByCreator;
    mapping(string => uint256[]) public memoriesByType;

    uint256 public nextTokenId = 1;
    uint256 public marketplaceFee = 250; // 2.5% in basis points
    uint256 public totalMemoriesCreated;
    uint256 public totalTradeVolume;

    // Events
    event MemoryMinted(
        uint256 indexed tokenId,
        address indexed creator,
        string memoryType,
        uint256 price
    );
    event MemoryListed(uint256 indexed tokenId, uint256 price);
    event MemoryUnlisted(uint256 indexed tokenId);
    event MemorySold(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed buyer,
        uint256 price
    );
    event MemoryAccessed(uint256 indexed tokenId, address indexed accessor);
    event MemoryUpdated(uint256 indexed tokenId, string newData);
    event PriceUpdated(uint256 indexed tokenId, uint256 oldPrice, uint256 newPrice);
    event MarketplaceFeeUpdated(uint256 oldFee, uint256 newFee);

    /**
     * @dev Constructor
     */
    constructor() ERC721("AgentMemory", "AMEM") Ownable(msg.sender) {}

    /**
     * @dev Mint a new memory NFT
     * @param _data IPFS hash or embedding data
     * @param _memoryType Type of memory
     * @param _price Initial price
     * @param _tokenURI Token metadata URI
     * @return tokenId ID of minted token
     */
    function mintMemory(
        string memory _data,
        string memory _memoryType,
        uint256 _price,
        string memory _tokenURI
    ) external returns (uint256 tokenId) {
        require(bytes(_data).length > 0, "Data required");
        require(bytes(_memoryType).length > 0, "Memory type required");

        tokenId = nextTokenId++;

        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, _tokenURI);

        memories[tokenId] = Memory({
            tokenId: tokenId,
            creator: msg.sender,
            data: _data,
            memoryType: _memoryType,
            price: _price,
            createdAt: block.timestamp,
            timesAccessed: 0,
            reputation: 100, // Starting reputation
            isListed: false
        });

        memoriesByCreator[msg.sender].push(tokenId);
        memoriesByType[_memoryType].push(tokenId);

        totalMemoriesCreated++;

        emit MemoryMinted(tokenId, msg.sender, _memoryType, _price);
    }

    /**
     * @dev List memory for sale
     * @param _tokenId Token ID
     * @param _price Sale price
     */
    function listMemory(uint256 _tokenId, uint256 _price) external {
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");
        require(_price > 0, "Price must be positive");

        memories[_tokenId].price = _price;
        memories[_tokenId].isListed = true;

        emit MemoryListed(_tokenId, _price);
    }

    /**
     * @dev Unlist memory from sale
     * @param _tokenId Token ID
     */
    function unlistMemory(uint256 _tokenId) external {
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");

        memories[_tokenId].isListed = false;

        emit MemoryUnlisted(_tokenId);
    }

    /**
     * @dev Buy a listed memory
     * @param _tokenId Token ID
     */
    function buyMemory(uint256 _tokenId) external payable nonReentrant {
        Memory storage memory_ = memories[_tokenId];
        require(memory_.isListed, "Memory not listed");
        require(msg.value >= memory_.price, "Insufficient payment");

        address seller = ownerOf(_tokenId);
        require(seller != msg.sender, "Cannot buy own memory");

        uint256 price = memory_.price;
        uint256 fee = (price * marketplaceFee) / 10000;
        uint256 sellerAmount = price - fee;

        // Transfer NFT
        _transfer(seller, msg.sender, _tokenId);

        // Update listing status
        memory_.isListed = false;

        // Track stats
        totalTradeVolume += price;

        // Send payment
        (bool sentToSeller, ) = payable(seller).call{value: sellerAmount}("");
        require(sentToSeller, "Failed to send to seller");

        // Refund excess
        if (msg.value > price) {
            (bool refunded, ) = payable(msg.sender).call{value: msg.value - price}("");
            require(refunded, "Refund failed");
        }

        emit MemorySold(_tokenId, seller, msg.sender, price);
    }

    /**
     * @dev Access memory data (read-only, increments access counter)
     * @param _tokenId Token ID
     * @return data Memory data
     * @return memoryType Memory type
     */
    function accessMemory(uint256 _tokenId)
        external
        returns (string memory data, string memory memoryType)
    {
        require(_exists(_tokenId), "Memory does not exist");

        Memory storage memory_ = memories[_tokenId];
        memory_.timesAccessed++;

        // Increase reputation based on usage
        if (memory_.timesAccessed % 10 == 0) {
            memory_.reputation = memory_.reputation < 1000
                ? memory_.reputation + 10
                : 1000;
        }

        emit MemoryAccessed(_tokenId, msg.sender);

        return (memory_.data, memory_.memoryType);
    }

    /**
     * @dev Update memory data (owner only)
     * @param _tokenId Token ID
     * @param _newData New data
     */
    function updateMemory(uint256 _tokenId, string memory _newData) external {
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");
        require(bytes(_newData).length > 0, "Data required");

        memories[_tokenId].data = _newData;

        emit MemoryUpdated(_tokenId, _newData);
    }

    /**
     * @dev Update memory price
     * @param _tokenId Token ID
     * @param _newPrice New price
     */
    function updatePrice(uint256 _tokenId, uint256 _newPrice) external {
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");
        require(_newPrice > 0, "Price must be positive");

        uint256 oldPrice = memories[_tokenId].price;
        memories[_tokenId].price = _newPrice;

        emit PriceUpdated(_tokenId, oldPrice, _newPrice);
    }

    /**
     * @dev Get memory details
     * @param _tokenId Token ID
     */
    function getMemory(uint256 _tokenId)
        external
        view
        returns (
            address creator,
            string memory data,
            string memory memoryType,
            uint256 price,
            uint256 createdAt,
            uint256 timesAccessed,
            uint256 reputation,
            bool isListed
        )
    {
        require(_exists(_tokenId), "Memory does not exist");
        Memory storage memory_ = memories[_tokenId];

        return (
            memory_.creator,
            memory_.data,
            memory_.memoryType,
            memory_.price,
            memory_.createdAt,
            memory_.timesAccessed,
            memory_.reputation,
            memory_.isListed
        );
    }

    /**
     * @dev Get memories by creator
     * @param _creator Creator address
     * @return Array of token IDs
     */
    function getMemoriesByCreator(address _creator)
        external
        view
        returns (uint256[] memory)
    {
        return memoriesByCreator[_creator];
    }

    /**
     * @dev Get memories by type
     * @param _memoryType Memory type
     * @return Array of token IDs
     */
    function getMemoriesByType(string memory _memoryType)
        external
        view
        returns (uint256[] memory)
    {
        return memoriesByType[_memoryType];
    }

    /**
     * @dev Get all listed memories
     * @return Array of token IDs that are listed
     */
    function getListedMemories() external view returns (uint256[] memory) {
        uint256 listedCount = 0;

        // Count listed memories
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (_exists(i) && memories[i].isListed) {
                listedCount++;
            }
        }

        // Populate array
        uint256[] memory listed = new uint256[](listedCount);
        uint256 index = 0;

        for (uint256 i = 1; i < nextTokenId; i++) {
            if (_exists(i) && memories[i].isListed) {
                listed[index++] = i;
            }
        }

        return listed;
    }

    /**
     * @dev Set marketplace fee
     * @param _newFee New fee in basis points (e.g., 250 = 2.5%)
     */
    function setMarketplaceFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high (max 10%)");
        uint256 oldFee = marketplaceFee;
        marketplaceFee = _newFee;
        emit MarketplaceFeeUpdated(oldFee, _newFee);
    }

    /**
     * @dev Withdraw accumulated fees
     */
    function withdrawFees() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");

        (bool sent, ) = payable(owner()).call{value: balance}("");
        require(sent, "Withdrawal failed");
    }

    /**
     * @dev Get marketplace statistics
     */
    function getMarketStats()
        external
        view
        returns (
            uint256 _totalMemories,
            uint256 _totalVolume,
            uint256 _marketplaceFee,
            uint256 _contractBalance
        )
    {
        return (
            totalMemoriesCreated,
            totalTradeVolume,
            marketplaceFee,
            address(this).balance
        );
    }

    // Override required functions
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    /**
     * @dev Check if token exists
     * @param tokenId Token ID
     * @return Whether token exists
     */
    function _exists(uint256 tokenId) internal view returns (bool) {
        return tokenId > 0 && tokenId < nextTokenId && ownerOf(tokenId) != address(0);
    }
}
