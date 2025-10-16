/**
 * Memory Manager - handles memory market interactions
 */

import { ethers, Contract, Wallet, BigNumber } from 'ethers';
import { Memory, EventCallback } from './types';
import { loadABI } from './utils';

export class MemoryManager {
  private wallet: Wallet;
  private marketAddress: string;
  private marketContract: Contract;

  constructor(wallet: Wallet, marketAddress: string) {
    this.wallet = wallet;
    this.marketAddress = marketAddress;

    const marketABI = loadABI('MemoryMarket');
    this.marketContract = new ethers.Contract(
      marketAddress,
      marketABI,
      wallet
    );
  }

  /**
   * Mint a new memory NFT
   * @param data IPFS hash or embedding data
   * @param memoryType Type of memory
   * @param price Price in ETH
   * @param tokenURI Token metadata URI
   * @returns Token ID
   */
  async mintMemory(
    data: string,
    memoryType: string,
    price: string,
    tokenURI: string
  ): Promise<string> {
    const priceWei = ethers.utils.parseEther(price);

    const tx = await this.marketContract.mintMemory(
      data,
      memoryType,
      priceWei,
      tokenURI
    );
    const receipt = await tx.wait();

    const event = receipt.events?.find((e: any) => e.event === 'MemoryMinted');
    const tokenId = event?.args?.tokenId;

    if (!tokenId) {
      throw new Error('Failed to get token ID from event');
    }

    return tokenId.toString();
  }

  /**
   * List memory for sale
   * @param tokenId Token ID
   * @param price Price in ETH
   * @returns Transaction receipt
   */
  async listMemory(tokenId: string, price: string) {
    const priceWei = ethers.utils.parseEther(price);
    const tx = await this.marketContract.listMemory(tokenId, priceWei);
    return tx.wait();
  }

  /**
   * Unlist memory from sale
   * @param tokenId Token ID
   * @returns Transaction receipt
   */
  async unlistMemory(tokenId: string) {
    const tx = await this.marketContract.unlistMemory(tokenId);
    return tx.wait();
  }

  /**
   * Buy a memory
   * @param tokenId Token ID
   * @param price Price in ETH
   * @returns Transaction receipt
   */
  async buyMemory(tokenId: string, price: string) {
    const priceWei = ethers.utils.parseEther(price);
    const tx = await this.marketContract.buyMemory(tokenId, {
      value: priceWei,
    });
    return tx.wait();
  }

  /**
   * Access memory data
   * @param tokenId Token ID
   * @returns Memory data and type
   */
  async accessMemory(
    tokenId: string
  ): Promise<{ data: string; memoryType: string }> {
    const result = await this.marketContract.accessMemory(tokenId);
    return {
      data: result.data,
      memoryType: result.memoryType,
    };
  }

  /**
   * Update memory data
   * @param tokenId Token ID
   * @param newData New data
   * @returns Transaction receipt
   */
  async updateMemory(tokenId: string, newData: string) {
    const tx = await this.marketContract.updateMemory(tokenId, newData);
    return tx.wait();
  }

  /**
   * Update memory price
   * @param tokenId Token ID
   * @param newPrice New price in ETH
   * @returns Transaction receipt
   */
  async updatePrice(tokenId: string, newPrice: string) {
    const priceWei = ethers.utils.parseEther(newPrice);
    const tx = await this.marketContract.updatePrice(tokenId, priceWei);
    return tx.wait();
  }

  /**
   * Get memory details
   * @param tokenId Token ID
   * @returns Memory details
   */
  async getMemory(tokenId: string): Promise<Memory> {
    const memory = await this.marketContract.getMemory(tokenId);

    return {
      tokenId: BigNumber.from(tokenId),
      creator: memory.creator,
      data: memory.data,
      memoryType: memory.memoryType,
      price: memory.price,
      createdAt: memory.createdAt,
      timesAccessed: memory.timesAccessed,
      reputation: memory.reputation,
      isListed: memory.isListed,
    };
  }

  /**
   * Get memories by creator
   * @param creator Creator address
   * @returns Array of token IDs
   */
  async getMemoriesByCreator(creator: string): Promise<string[]> {
    const tokenIds = await this.marketContract.getMemoriesByCreator(creator);
    return tokenIds.map((id: BigNumber) => id.toString());
  }

  /**
   * Get memories by type
   * @param memoryType Memory type
   * @returns Array of token IDs
   */
  async getMemoriesByType(memoryType: string): Promise<string[]> {
    const tokenIds = await this.marketContract.getMemoriesByType(memoryType);
    return tokenIds.map((id: BigNumber) => id.toString());
  }

  /**
   * Get all listed memories
   * @returns Array of token IDs
   */
  async getListedMemories(): Promise<string[]> {
    const tokenIds = await this.marketContract.getListedMemories();
    return tokenIds.map((id: BigNumber) => id.toString());
  }

  /**
   * Get marketplace statistics
   * @returns Market stats
   */
  async getMarketStats(): Promise<{
    totalMemories: string;
    totalVolume: string;
    marketplaceFee: string;
    contractBalance: string;
  }> {
    const stats = await this.marketContract.getMarketStats();

    return {
      totalMemories: stats._totalMemories.toString(),
      totalVolume: ethers.utils.formatEther(stats._totalVolume),
      marketplaceFee: stats._marketplaceFee.toString(),
      contractBalance: ethers.utils.formatEther(stats._contractBalance),
    };
  }

  /**
   * Get owner of memory
   * @param tokenId Token ID
   * @returns Owner address
   */
  async ownerOf(tokenId: string): Promise<string> {
    return this.marketContract.ownerOf(tokenId);
  }

  /**
   * Subscribe to MemoryMinted events
   * @param callback Callback function
   */
  onMemoryMinted(callback: EventCallback) {
    this.marketContract.on('MemoryMinted', callback);
  }

  /**
   * Subscribe to MemorySold events
   * @param callback Callback function
   */
  onMemorySold(callback: EventCallback) {
    this.marketContract.on('MemorySold', callback);
  }

  /**
   * Subscribe to MemoryListed events
   * @param callback Callback function
   */
  onMemoryListed(callback: EventCallback) {
    this.marketContract.on('MemoryListed', callback);
  }

  /**
   * Subscribe to MemoryAccessed events
   * @param callback Callback function
   */
  onMemoryAccessed(callback: EventCallback) {
    this.marketContract.on('MemoryAccessed', callback);
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    this.marketContract.removeAllListeners();
  }
}
