/**
 * Main AgentForge SDK class
 */

import { ethers, JsonRpcProvider, Wallet } from 'ethers';
import { AgentManager } from './agent';
import { SwarmManager } from './swarm';
import { MemoryManager } from './memory';
import { IPFSManager } from './ipfs';
import { AgentForgeConfig, SwarmConfig } from './types';

export class AgentForge {
  public provider: JsonRpcProvider;
  public wallet: Wallet;
  public agentManager: AgentManager;
  public swarmManager: SwarmManager;
  public memoryManager: MemoryManager;
  public ipfsManager?: IPFSManager;

  private config: AgentForgeConfig;

  constructor(config: AgentForgeConfig) {
    this.config = config;

    // Initialize provider
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);

    // Initialize wallet
    this.wallet = new ethers.Wallet(config.privateKey, this.provider);

    // Initialize managers
    this.agentManager = new AgentManager(
      this.wallet,
      config.factoryAddress || ''
    );

    this.swarmManager = new SwarmManager(
      this.wallet,
      config.coordinatorAddress || ''
    );

    this.memoryManager = new MemoryManager(
      this.wallet,
      config.memoryMarketAddress || ''
    );

    // Initialize IPFS if configured
    if (process.env.IPFS_HOST) {
      this.ipfsManager = new IPFSManager({
        host: process.env.IPFS_HOST,
        port: parseInt(process.env.IPFS_PORT || '5001'),
        protocol: process.env.IPFS_PROTOCOL || 'https',
        projectId: process.env.IPFS_PROJECT_ID,
        projectSecret: process.env.IPFS_PROJECT_SECRET,
      });
    }
  }

  /**
   * Deploy a new agent
   * @param agentType Type of agent to deploy
   * @param initialStake Initial stake amount in ETH
   * @returns Agent address
   */
  async deployAgent(
    agentType: string,
    initialStake: string = '0'
  ): Promise<string> {
    return this.agentManager.createAgent(agentType, initialStake);
  }

  /**
   * Deploy a swarm of agents
   * @param config Swarm configuration
   * @returns Swarm object with agent addresses
   */
  async deploySwarm(config: SwarmConfig) {
    const { numAgents, agentType, initialStake = '0', swarmType = 'default' } = config;

    console.log(`Deploying swarm of ${numAgents} ${agentType} agents...`);

    // Create agents
    const agents: string[] = [];
    for (let i = 0; i < numAgents; i++) {
      const agentAddress = await this.agentManager.createAgent(agentType, initialStake);
      agents.push(agentAddress);
      console.log(`Agent ${i + 1}/${numAgents} deployed: ${agentAddress}`);
    }

    // Create swarm with first agent as leader
    const leader = agents[0];
    const swarmId = await this.swarmManager.createSwarm(leader, swarmType);

    console.log(`Swarm ${swarmId} created with leader ${leader}`);

    // Add remaining agents to swarm
    for (let i = 1; i < agents.length; i++) {
      await this.swarmManager.addAgentToSwarm(swarmId, agents[i]);
      console.log(`Added agent ${agents[i]} to swarm`);
    }

    return {
      swarmId,
      leader,
      members: agents,
      agentType,
      swarmType,
    };
  }

  /**
   * Get agent statistics
   * @param agentAddress Agent address
   * @returns Agent stats
   */
  async getAgentStats(agentAddress: string) {
    return this.agentManager.getAgentStats(agentAddress);
  }

  /**
   * Execute task on agent
   * @param agentAddress Agent address
   * @param task Task description
   * @returns Transaction receipt
   */
  async executeTask(agentAddress: string, task: string) {
    return this.agentManager.executeTask(agentAddress, task);
  }

  /**
   * Create a governance proposal
   * @param description Proposal description
   * @param taskType Task type
   * @returns Proposal ID
   */
  async createProposal(description: string, taskType: string) {
    return this.swarmManager.createProposal(description, taskType);
  }

  /**
   * Vote on a proposal
   * @param proposalId Proposal ID
   * @param support Support (true) or oppose (false)
   * @returns Transaction receipt
   */
  async vote(proposalId: string, support: boolean) {
    return this.swarmManager.vote(proposalId, support);
  }

  /**
   * Mint a memory NFT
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
  ) {
    return this.memoryManager.mintMemory(data, memoryType, price, tokenURI);
  }

  /**
   * Buy a memory from the marketplace
   * @param tokenId Token ID
   * @param price Price in ETH
   * @returns Transaction receipt
   */
  async buyMemory(tokenId: string, price: string) {
    return this.memoryManager.buyMemory(tokenId, price);
  }

  /**
   * Upload data to IPFS
   * @param data Data to upload
   * @returns IPFS hash
   */
  async uploadToIPFS(data: any): Promise<string> {
    if (!this.ipfsManager) {
      throw new Error('IPFS not configured');
    }
    return this.ipfsManager.add(data);
  }

  /**
   * Retrieve data from IPFS
   * @param hash IPFS hash
   * @returns Retrieved data
   */
  async getFromIPFS(hash: string): Promise<any> {
    if (!this.ipfsManager) {
      throw new Error('IPFS not configured');
    }
    return this.ipfsManager.get(hash);
  }

  /**
   * Monitor events
   * @param eventName Event name
   * @param callback Callback function
   */
  async monitorEvents(eventName: string, callback: (event: any) => void) {
    // Subscribe to events based on event name
    switch (eventName) {
      case 'TaskExecuted':
        this.agentManager.onTaskExecuted(callback);
        break;
      case 'ProposalCreated':
        this.swarmManager.onProposalCreated(callback);
        break;
      case 'VoteCast':
        this.swarmManager.onVoteCast(callback);
        break;
      case 'MemorySold':
        this.memoryManager.onMemorySold(callback);
        break;
      default:
        console.warn(`Unknown event: ${eventName}`);
    }
  }

  /**
   * Get current gas price
   * @returns Gas price in gwei
   */
  async getGasPrice(): Promise<string> {
    const feeData = await this.provider.getFeeData();
    const gasPrice = feeData.gasPrice || 0n;
    return ethers.formatUnits(gasPrice, 'gwei');
  }

  /**
   * Get wallet balance
   * @returns Balance in ETH
   */
  async getBalance(): Promise<string> {
    const balance = await this.provider.getBalance(this.wallet.address);
    return ethers.formatEther(balance);
  }

  /**
   * Get network information
   * @returns Network info
   */
  async getNetwork() {
    return this.provider.getNetwork();
  }

  /**
   * Disconnect and cleanup
   */
  disconnect() {
    this.agentManager.removeAllListeners();
    this.swarmManager.removeAllListeners();
    this.memoryManager.removeAllListeners();
  }
}
