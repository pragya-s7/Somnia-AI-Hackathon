/**
 * Swarm Manager - handles swarm coordination and governance
 */

import { ethers, Contract, Wallet, BigNumber } from 'ethers';
import { Proposal, SwarmInfo, EventCallback } from './types';
import { loadABI } from './utils';

export class SwarmManager {
  private wallet: Wallet;
  private coordinatorAddress: string;
  private coordinatorContract: Contract;

  constructor(wallet: Wallet, coordinatorAddress: string) {
    this.wallet = wallet;
    this.coordinatorAddress = coordinatorAddress;

    const coordinatorABI = loadABI('SwarmCoordinator');
    this.coordinatorContract = new ethers.Contract(
      coordinatorAddress,
      coordinatorABI,
      wallet
    );
  }

  /**
   * Register an agent with the coordinator
   * @param agentAddress Agent address
   * @returns Transaction receipt
   */
  async registerAgent(agentAddress: string) {
    const tx = await this.coordinatorContract.registerAgent(agentAddress);
    return tx.wait();
  }

  /**
   * Create a new swarm
   * @param leader Leader agent address
   * @param swarmType Type of swarm
   * @returns Swarm ID
   */
  async createSwarm(leader: string, swarmType: string): Promise<string> {
    const tx = await this.coordinatorContract.createSwarm(leader, swarmType);
    const receipt = await tx.wait();

    const event = receipt.events?.find((e: any) => e.event === 'SwarmCreated');
    const swarmId = event?.args?.swarmId;

    if (!swarmId) {
      throw new Error('Failed to get swarm ID from event');
    }

    return swarmId.toString();
  }

  /**
   * Add agent to swarm
   * @param swarmId Swarm ID
   * @param agentAddress Agent address
   * @returns Transaction receipt
   */
  async addAgentToSwarm(swarmId: string, agentAddress: string) {
    const tx = await this.coordinatorContract.addAgentToSwarm(
      swarmId,
      agentAddress
    );
    return tx.wait();
  }

  /**
   * Remove agent from swarm
   * @param swarmId Swarm ID
   * @param agentAddress Agent address
   * @returns Transaction receipt
   */
  async removeAgentFromSwarm(swarmId: string, agentAddress: string) {
    const tx = await this.coordinatorContract.removeAgentFromSwarm(
      swarmId,
      agentAddress
    );
    return tx.wait();
  }

  /**
   * Create a governance proposal
   * @param description Proposal description
   * @param taskType Task type
   * @returns Proposal ID
   */
  async createProposal(
    description: string,
    taskType: string
  ): Promise<string> {
    const tx = await this.coordinatorContract.createProposal(
      description,
      taskType
    );
    const receipt = await tx.wait();

    const event = receipt.events?.find(
      (e: any) => e.event === 'ProposalCreated'
    );
    const proposalId = event?.args?.proposalId;

    if (!proposalId) {
      throw new Error('Failed to get proposal ID from event');
    }

    return proposalId.toString();
  }

  /**
   * Vote on a proposal
   * @param proposalId Proposal ID
   * @param support Support (true) or oppose (false)
   * @returns Transaction receipt
   */
  async vote(proposalId: string, support: boolean) {
    const tx = await this.coordinatorContract.vote(proposalId, support);
    return tx.wait();
  }

  /**
   * Execute a proposal
   * @param proposalId Proposal ID
   * @returns Transaction receipt
   */
  async executeProposal(proposalId: string) {
    const tx = await this.coordinatorContract.executeProposal(proposalId);
    return tx.wait();
  }

  /**
   * Delegate task within swarm
   * @param swarmId Swarm ID
   * @param fromAgent From agent address
   * @param toAgent To agent address
   * @param task Task description
   * @returns Transaction receipt
   */
  async delegateTask(
    swarmId: string,
    fromAgent: string,
    toAgent: string,
    task: string
  ) {
    const tx = await this.coordinatorContract.delegateTask(
      swarmId,
      fromAgent,
      toAgent,
      task
    );
    return tx.wait();
  }

  /**
   * Get swarm members
   * @param swarmId Swarm ID
   * @returns Array of member addresses
   */
  async getSwarmMembers(swarmId: string): Promise<string[]> {
    return this.coordinatorContract.getSwarmMembers(swarmId);
  }

  /**
   * Get proposal details
   * @param proposalId Proposal ID
   * @returns Proposal details
   */
  async getProposalDetails(proposalId: string): Promise<Proposal> {
    const details = await this.coordinatorContract.getProposalDetails(
      proposalId
    );

    return {
      id: BigNumber.from(proposalId),
      proposer: details.proposer,
      description: details.description,
      votesFor: details.votesFor,
      votesAgainst: details.votesAgainst,
      deadline: details.deadline,
      executed: details.executed,
      passed: details.passed,
    };
  }

  /**
   * Check if address has voted on proposal
   * @param proposalId Proposal ID
   * @param voter Voter address
   * @returns Whether voted
   */
  async hasVoted(proposalId: string, voter: string): Promise<boolean> {
    return this.coordinatorContract.hasVoted(proposalId, voter);
  }

  /**
   * Get swarm information
   * @param swarmId Swarm ID
   * @returns Swarm info
   */
  async getSwarmInfo(swarmId: string): Promise<SwarmInfo> {
    const swarm = await this.coordinatorContract.swarms(swarmId);
    const members = await this.getSwarmMembers(swarmId);

    return {
      id: swarm.id,
      leader: swarm.leader,
      members,
      swarmType: swarm.swarmType,
      isActive: swarm.isActive,
      createdAt: swarm.createdAt,
    };
  }

  /**
   * Subscribe to ProposalCreated events
   * @param callback Callback function
   */
  onProposalCreated(callback: EventCallback) {
    this.coordinatorContract.on('ProposalCreated', callback);
  }

  /**
   * Subscribe to VoteCast events
   * @param callback Callback function
   */
  onVoteCast(callback: EventCallback) {
    this.coordinatorContract.on('VoteCast', callback);
  }

  /**
   * Subscribe to SwarmCreated events
   * @param callback Callback function
   */
  onSwarmCreated(callback: EventCallback) {
    this.coordinatorContract.on('SwarmCreated', callback);
  }

  /**
   * Subscribe to TaskDelegated events
   * @param callback Callback function
   */
  onTaskDelegated(callback: EventCallback) {
    this.coordinatorContract.on('TaskDelegated', callback);
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    this.coordinatorContract.removeAllListeners();
  }
}
