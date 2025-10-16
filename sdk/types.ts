/**
 * Type definitions for AgentForge SDK
 */

import { BigNumber } from 'ethers';

export interface AgentForgeConfig {
  rpcUrl: string;
  privateKey: string;
  factoryAddress?: string;
  coordinatorAddress?: string;
  memoryMarketAddress?: string;
  zkpVerifierAddress?: string;
  oracleAddress?: string;
  bridgeAddress?: string;
  ipfsStorageAddress?: string;
}

export interface AgentStats {
  agentType: string;
  stakedAmount: BigNumber;
  reputation: BigNumber;
  tasksCompleted: BigNumber;
  tasksFailed: BigNumber;
  isActive: boolean;
}

export interface AgentConfig {
  agentType: string;
  initialStake?: string;
}

export interface SwarmConfig {
  numAgents: number;
  agentType: string;
  initialStake?: string;
  swarmType?: string;
}

export interface Proposal {
  id: BigNumber;
  proposer: string;
  description: string;
  votesFor: BigNumber;
  votesAgainst: BigNumber;
  deadline: BigNumber;
  executed: boolean;
  passed: boolean;
}

export interface Memory {
  tokenId: BigNumber;
  creator: string;
  data: string;
  memoryType: string;
  price: BigNumber;
  createdAt: BigNumber;
  timesAccessed: BigNumber;
  reputation: BigNumber;
  isListed: boolean;
}

export interface SwarmInfo {
  id: BigNumber;
  leader: string;
  members: string[];
  swarmType: string;
  isActive: boolean;
  createdAt: BigNumber;
}

export interface TaskExecutionEvent {
  executor: string;
  task: string;
  success: boolean;
  timestamp: BigNumber;
}

export interface ProposalCreatedEvent {
  proposalId: BigNumber;
  proposer: string;
  description: string;
  deadline: BigNumber;
}

export interface VoteCastEvent {
  proposalId: BigNumber;
  voter: string;
  support: boolean;
  weight: BigNumber;
}

export interface MemoryMintedEvent {
  tokenId: BigNumber;
  creator: string;
  memoryType: string;
  price: BigNumber;
}

export interface IPFSConfig {
  host: string;
  port: number;
  protocol: string;
  projectId?: string;
  projectSecret?: string;
}

export interface ZKProof {
  a: [BigNumber, BigNumber];
  b: [[BigNumber, BigNumber], [BigNumber, BigNumber]];
  c: [BigNumber, BigNumber];
}

export interface OracleRequest {
  requestId: string;
  requester: string;
  requestType: string;
  params: string;
  timestamp: BigNumber;
  fulfilled: boolean;
}

export interface BridgeMessage {
  sourceChainId: BigNumber;
  sourceContract: string;
  destinationContract: string;
  data: string;
  timestamp: BigNumber;
  messageHash: string;
  executed: boolean;
}

export enum EventType {
  AgentCreated = 'AgentCreated',
  TaskExecuted = 'TaskExecuted',
  ProposalCreated = 'ProposalCreated',
  VoteCast = 'VoteCast',
  SwarmCreated = 'SwarmCreated',
  MemoryMinted = 'MemoryMinted',
  MemorySold = 'MemorySold',
}

export type EventCallback = (event: any) => void;
