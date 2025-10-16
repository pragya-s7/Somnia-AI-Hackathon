/**
 * Agent Manager - handles agent contract interactions
 */

import { ethers, Contract, Wallet } from 'ethers';
import { AgentStats, EventCallback } from './types';
import { loadABI } from './utils';

export class AgentManager {
  private wallet: Wallet;
  private factoryAddress: string;
  private factoryContract: Contract;
  private agentContracts: Map<string, Contract>;

  constructor(wallet: Wallet, factoryAddress: string) {
    this.wallet = wallet;
    this.factoryAddress = factoryAddress;
    this.agentContracts = new Map();

    // Load factory contract
    const factoryABI = loadABI('AgentFactory');
    this.factoryContract = new ethers.Contract(
      factoryAddress,
      factoryABI,
      wallet
    );
  }

  /**
   * Create a new agent
   * @param agentType Type of agent
   * @param creationFee Fee for creating agent
   * @returns Agent address
   */
  async createAgent(agentType: string, creationFee: string = '0'): Promise<string> {
    const tx = await this.factoryContract.createAgent(agentType, {
      value: ethers.utils.parseEther(creationFee),
    });

    const receipt = await tx.wait();

    // Extract agent address from event
    const event = receipt.events?.find((e: any) => e.event === 'AgentCreated');
    const agentAddress = event?.args?.agentAddress;

    if (!agentAddress) {
      throw new Error('Failed to get agent address from event');
    }

    // Load agent contract
    this._loadAgentContract(agentAddress);

    return agentAddress;
  }

  /**
   * Create multiple agents in batch
   * @param agentType Type of agents
   * @param count Number of agents
   * @param totalFee Total creation fee
   * @returns Array of agent addresses
   */
  async createAgentBatch(
    agentType: string,
    count: number,
    totalFee: string
  ): Promise<string[]> {
    const tx = await this.factoryContract.createAgentBatch(agentType, count, {
      value: ethers.utils.parseEther(totalFee),
    });

    const receipt = await tx.wait();

    // Extract agent addresses from events
    const agents: string[] = [];
    for (const event of receipt.events || []) {
      if (event.event === 'AgentCreated') {
        const agentAddress = event.args?.agentAddress;
        if (agentAddress) {
          agents.push(agentAddress);
          this._loadAgentContract(agentAddress);
        }
      }
    }

    return agents;
  }

  /**
   * Execute a task on an agent
   * @param agentAddress Agent address
   * @param task Task description
   * @returns Transaction receipt
   */
  async executeTask(agentAddress: string, task: string) {
    const agent = this._getAgentContract(agentAddress);
    const tx = await agent.executeTask(task);
    return tx.wait();
  }

  /**
   * Stake tokens on an agent
   * @param agentAddress Agent address
   * @param amount Amount to stake in ETH
   * @returns Transaction receipt
   */
  async stake(agentAddress: string, amount: string) {
    const agent = this._getAgentContract(agentAddress);
    const tx = await agent.stake({
      value: ethers.utils.parseEther(amount),
    });
    return tx.wait();
  }

  /**
   * Unstake tokens from an agent
   * @param agentAddress Agent address
   * @param amount Amount to unstake in ETH
   * @returns Transaction receipt
   */
  async unstake(agentAddress: string, amount: string) {
    const agent = this._getAgentContract(agentAddress);
    const tx = await agent.unstake(ethers.utils.parseEther(amount));
    return tx.wait();
  }

  /**
   * Get agent statistics
   * @param agentAddress Agent address
   * @returns Agent stats
   */
  async getAgentStats(agentAddress: string): Promise<AgentStats> {
    const agent = this._getAgentContract(agentAddress);
    const stats = await agent.getStats();

    return {
      agentType: stats._agentType,
      stakedAmount: stats._stakedAmount,
      reputation: stats._reputation,
      tasksCompleted: stats._tasksCompleted,
      tasksFailed: stats._tasksFailed,
      isActive: stats._isActive,
    };
  }

  /**
   * Get agent voting power
   * @param agentAddress Agent address
   * @returns Voting power
   */
  async getVotingPower(agentAddress: string): Promise<string> {
    const agent = this._getAgentContract(agentAddress);
    const power = await agent.getVotingPower();
    return power.toString();
  }

  /**
   * Activate an agent
   * @param agentAddress Agent address
   * @returns Transaction receipt
   */
  async activate(agentAddress: string) {
    const agent = this._getAgentContract(agentAddress);
    const tx = await agent.activate();
    return tx.wait();
  }

  /**
   * Deactivate an agent
   * @param agentAddress Agent address
   * @returns Transaction receipt
   */
  async deactivate(agentAddress: string) {
    const agent = this._getAgentContract(agentAddress);
    const tx = await agent.deactivate();
    return tx.wait();
  }

  /**
   * Get all agents
   * @returns Array of agent addresses
   */
  async getAllAgents(): Promise<string[]> {
    return this.factoryContract.getAllAgents();
  }

  /**
   * Get agents by owner
   * @param owner Owner address
   * @returns Array of agent addresses
   */
  async getAgentsByOwner(owner: string): Promise<string[]> {
    return this.factoryContract.getAgentsByOwner(owner);
  }

  /**
   * Get agents by type
   * @param agentType Agent type
   * @returns Array of agent addresses
   */
  async getAgentsByType(agentType: string): Promise<string[]> {
    return this.factoryContract.getAgentsByType(agentType);
  }

  /**
   * Subscribe to TaskExecuted events
   * @param callback Callback function
   */
  onTaskExecuted(callback: EventCallback) {
    this.factoryContract.on('AgentCreated', async (agentAddress: string) => {
      const agent = this._loadAgentContract(agentAddress);
      agent.on('TaskExecuted', callback);
    });
  }

  /**
   * Subscribe to AgentCreated events
   * @param callback Callback function
   */
  onAgentCreated(callback: EventCallback) {
    this.factoryContract.on('AgentCreated', callback);
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    this.factoryContract.removeAllListeners();
    this.agentContracts.forEach((contract) => {
      contract.removeAllListeners();
    });
  }

  /**
   * Load agent contract instance
   * @param agentAddress Agent address
   * @returns Contract instance
   */
  private _loadAgentContract(agentAddress: string): Contract {
    if (this.agentContracts.has(agentAddress)) {
      return this.agentContracts.get(agentAddress)!;
    }

    const agentABI = loadABI('Agent');
    const contract = new ethers.Contract(agentAddress, agentABI, this.wallet);
    this.agentContracts.set(agentAddress, contract);

    return contract;
  }

  /**
   * Get agent contract instance
   * @param agentAddress Agent address
   * @returns Contract instance
   */
  private _getAgentContract(agentAddress: string): Contract {
    if (!this.agentContracts.has(agentAddress)) {
      return this._loadAgentContract(agentAddress);
    }
    return this.agentContracts.get(agentAddress)!;
  }
}
