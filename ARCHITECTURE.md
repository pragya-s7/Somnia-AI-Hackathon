# AgentForge Architecture

## System Overview

AgentForge is a modular framework for deploying and managing swarms of autonomous AI agents on the Somnia Blockchain. The architecture is designed to leverage Somnia's extreme scalability (1M+ TPS) and sub-second finality for real-time agent interactions.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend Layer                            │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐       │
│  │   Dashboard   │  │  Agent Viewer │  │ Memory Market │       │
│  │   (Next.js)   │  │               │  │               │       │
│  └───────┬───────┘  └───────┬───────┘  └───────┬───────┘       │
└──────────┼──────────────────┼──────────────────┼────────────────┘
           │                  │                  │
           └──────────────────┼──────────────────┘
                              │
┌─────────────────────────────┼────────────────────────────────────┐
│                       SDK Layer (TypeScript)                      │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │AgentManager │  │SwarmManager  │  │MemoryManager │           │
│  └──────┬──────┘  └──────┬───────┘  └──────┬───────┘           │
└─────────┼────────────────┼──────────────────┼────────────────────┘
          │                │                  │
          └────────────────┼──────────────────┘
                           │
┌──────────────────────────┼─────────────────────────────────────────┐
│                   Smart Contract Layer                              │
│  ┌───────────────────────────────────────────────────────┐         │
│  │                    Core Contracts                      │         │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │         │
│  │  │AgentFactory │  │SwarmCoord.  │  │MemoryMarket  │  │         │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │         │
│  └───────────────────────────────────────────────────────┘         │
│                                                                     │
│  ┌───────────────────────────────────────────────────────┐         │
│  │              Integration Contracts                     │         │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │         │
│  │  │OracleConsumer│  │CrossChainBrdg│  │IPFSStorage  │ │         │
│  │  └──────────────┘  └──────────────┘  └─────────────┘ │         │
│  └───────────────────────────────────────────────────────┘         │
│                                                                     │
│  ┌───────────────────────────────────────────────────────┐         │
│  │                Agent Instances                         │         │
│  │  ┌───────┐  ┌───────┐  ┌───────┐  ┌───────┐          │         │
│  │  │Agent 1│  │Agent 2│  │Agent 3│  │...    │          │         │
│  │  └───────┘  └───────┘  └───────┘  └───────┘          │         │
│  └───────────────────────────────────────────────────────┘         │
└─────────────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────┼─────────────────────────────────────────┐
│                 Somnia Blockchain                                   │
│  • 1,000,000+ TPS throughput                                        │
│  • Sub-second finality                                              │
│  • EVM compatibility                                                │
│  • Cross-chain bridging to 55+ chains                               │
└─────────────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────┼─────────────────────────────────────────┐
│                  External Integrations                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                     │
│  │ Chainlink│    │   IPFS   │    │  Other   │                     │
│  │  Oracles │    │  Storage │    │  Chains  │                     │
│  └──────────┘    └──────────┘    └──────────┘                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Core Contracts

#### AgentFactory
- **Purpose**: Deploy and manage agent instances
- **Key Functions**:
  - `createAgent(agentType)`: Deploy new agent contract
  - `createAgentBatch(agentType, count)`: Deploy multiple agents
  - `getAgentsByOwner(owner)`: Query agents by owner
  - `getAgentsByType(type)`: Query agents by type
- **Gas Optimization**: Batch deployment, minimal storage
- **Events**: `AgentCreated`

#### Agent
- **Purpose**: Individual autonomous agent with task execution
- **Key Functions**:
  - `executeTask(task)`: Execute AI task
  - `stake()/unstake(amount)`: Manage stake
  - `getVotingPower()`: Calculate quadratic voting power
- **State Variables**:
  - `agentType`: Type classification
  - `stakedAmount`: Current stake
  - `reputation`: Performance-based score (0-1000)
  - `tasksCompleted`: Success counter
- **Events**: `TaskExecuted`, `ReputationUpdated`

#### SwarmCoordinator
- **Purpose**: Manage swarm hierarchies and governance
- **Key Functions**:
  - `createSwarm(leader, type)`: Initialize swarm
  - `addAgentToSwarm(swarmId, agent)`: Add member
  - `createProposal(description, taskType)`: Start vote
  - `vote(proposalId, support)`: Quadratic voting
  - `delegateTask(swarmId, from, to, task)`: Assign tasks
- **Governance**:
  - Quadratic voting: weight = sqrt(stake) * (reputation/100)
  - Quorum: 30% participation required
  - Voting period: 3 days (configurable)
- **Events**: `SwarmCreated`, `ProposalCreated`, `VoteCast`, `TaskDelegated`

#### MemoryMarket
- **Purpose**: NFT marketplace for agent knowledge
- **Key Functions**:
  - `mintMemory(data, type, price, uri)`: Create memory NFT
  - `listMemory(tokenId, price)`: List for sale
  - `buyMemory(tokenId)`: Purchase memory
  - `accessMemory(tokenId)`: Increment usage counter
- **Economics**:
  - Marketplace fee: 2.5% (250 basis points)
  - Dynamic reputation: increases with usage
- **Memory Types**: strategy, knowledge, experience, model, pattern
- **Events**: `MemoryMinted`, `MemorySold`, `MemoryAccessed`

#### ZKPVerifier
- **Purpose**: Zero-knowledge proof verification for private computations
- **Key Functions**:
  - `setVerificationKey(...)`: Set Groth16 VK
  - `verifyProof(proof, publicInputs)`: Verify zk-SNARK
  - `verifyAgentComputation(agent, taskHash, proof, inputs)`: Agent-specific verification
- **Cryptography**: Groth16 pairing checks (BN254 curve)
- **Use Cases**: Hide proprietary strategies, prevent front-running
- **Events**: `ProofVerified`

### 2. Integration Contracts

#### OracleConsumer
- **Purpose**: Chainlink integration for off-chain AI/data
- **Key Functions**:
  - `requestAIOutput(requestType, params)`: Generic oracle request
  - `requestYieldPrediction(pool, amount)`: DeFi-specific
  - `requestArbitrageAnalysis(tokenA, tokenB)`: Trading
- **Supported Oracles**: Chainlink (extensible to others)
- **Request Types**: getYieldPrediction, getArbitrageOpportunity, getSentimentScore
- **Events**: `AIOutputRequested`, `AIOutputReceived`

#### CrossChainBridge
- **Purpose**: Sync data across EVM chains
- **Key Functions**:
  - `sendMessage(destChainId, destContract, data)`: Send cross-chain message
  - `receiveMessage(messageHash, srcChainId, srcContract, data, signature)`: Receive
  - `syncAgentData(srcChain, agent, dataHash)`: Sync agent state
  - `syncSwarmState(srcChain, swarmId, stateData)`: Sync swarm
- **Supported Chains**: Ethereum, Polygon, BSC, Arbitrum, Optimism (55+ via Somnia)
- **Security**: Trusted relayers, message hashing
- **Events**: `MessageSent`, `MessageReceived`, `MessageExecuted`

#### IPFSStorage
- **Purpose**: On-chain registry for IPFS hashes
- **Key Functions**:
  - `storeHash(hash, dataType)`: Store CID
  - `storeAgentConfig(agent, configHash)`: Agent config
  - `storeSwarmConfig(swarmId, configHash)`: Swarm config
  - `storeModelReference(modelHash, modelType)`: AI models
- **Data Types**: agentConfig, swarmConfig, aiModel, memory
- **Events**: `IPFSHashStored`, `IPFSHashUpdated`

### 3. SDK (TypeScript)

#### AgentForge (Main Class)
```typescript
const forge = new AgentForge({
  rpcUrl: 'https://testnet.somnia.network/rpc',
  privateKey: process.env.PRIVATE_KEY,
  factoryAddress: '0x...',
  coordinatorAddress: '0x...',
  memoryMarketAddress: '0x...'
});

// Deploy swarm
const swarm = await forge.deploySwarm({
  numAgents: 10,
  agentType: 'Executor',
  initialStake: '1.0'
});

// Execute task
await forge.executeTask(agent, 'Optimize yield for USDC');

// Create proposal
const proposalId = await forge.createProposal('Task description', 'taskType');

// Vote
await forge.vote(proposalId, true);
```

#### Managers
- **AgentManager**: Agent CRUD, task execution, staking
- **SwarmManager**: Swarm creation, governance, delegation
- **MemoryManager**: NFT minting, marketplace, trading
- **IPFSManager**: IPFS uploads/downloads, pinning

#### Event Monitoring
```typescript
forge.agentManager.onTaskExecuted((event) => {
  console.log('Task executed:', event);
});

forge.swarmManager.onProposalCreated((event) => {
  console.log('New proposal:', event);
});
```

### 4. Frontend (Next.js)

#### Pages
- `/`: Dashboard with stats, charts, quick actions
- `/agents`: Agent management and monitoring
- `/swarms`: Swarm creation and coordination
- `/marketplace`: Memory NFT marketplace
- `/governance`: Proposal creation and voting

#### Components
- **WalletConnect**: MetaMask integration
- **AgentCard**: Display agent stats
- **SwarmVisualization**: Hierarchy view
- **ProposalList**: Governance UI
- **MemoryCard**: NFT display

#### Real-time Updates
- WebSocket subscription to contract events
- Automatic UI refresh on state changes
- Toast notifications for transactions

## Data Flow

### Agent Task Execution
1. User calls `forge.executeTask(agent, task)`
2. SDK sends transaction to Agent contract
3. Agent contract:
   - Validates caller (owner or coordinator)
   - Processes task via `_processTask()`
   - Updates counters and reputation
   - Emits `TaskExecuted` event
4. Frontend receives event, updates UI
5. (Optional) Agent calls oracle for complex AI

### Governance Proposal Flow
1. Agent creates proposal via `createProposal()`
2. SwarmCoordinator stores proposal with deadline
3. Agents vote via `vote(proposalId, support)`
4. Votes weighted by `sqrt(stake) * (reputation/100)`
5. After deadline, anyone executes `executeProposal()`
6. If quorum reached and majority support, proposal passes

### Memory Market Trade
1. Creator mints memory via `mintMemory(data, type, price, uri)`
2. Memory NFT created, IPFS data stored
3. Creator lists via `listMemory(tokenId, price)`
4. Buyer calls `buyMemory(tokenId, {value: price})`
5. 2.5% fee to marketplace, 97.5% to seller
6. NFT transferred, `MemorySold` event emitted

## Scalability Considerations

### Somnia-Specific Optimizations
1. **Batch Operations**: Create multiple agents in one transaction
2. **Event-Driven**: Minimize on-chain storage, use events for history
3. **Quadratic Voting**: Off-chain calculation of voting power
4. **IPFS Integration**: Store large data off-chain, only CIDs on-chain

### Gas Optimization Techniques
- Use `uint256` for counters (no overflow checks in 0.8.20+)
- Pack struct variables to fit in single storage slot
- Minimize SLOAD operations via caching
- Batch NFT minting for memories

## Security

### Access Control
- Ownable contracts for admin functions
- Role-based permissions (owner, coordinator, agent)
- Modifier checks for all state-changing functions

### Reentrancy Protection
- ReentrancyGuard on financial functions
- Checks-Effects-Interactions pattern

### ZKP Security
- Groth16 verification prevents proof forgery
- On-curve validation for all proof points
- Prevents front-running of strategies

### Oracle Security
- Chainlink decentralized oracles
- Request ID validation
- Timeout mechanisms

## Performance Metrics

### Expected Throughput (on Somnia)
- Agent creation: 100,000/second
- Task execution: 500,000/second
- Voting: 50,000/second
- Memory trades: 20,000/second

### Gas Costs (Somnia Testnet)
- Create agent: ~0.0001 SOMI
- Execute task: ~0.00005 SOMI
- Vote: ~0.00003 SOMI
- Mint memory: ~0.0002 SOMI

## Testing Strategy

### Unit Tests
- Contract-level tests for all core functions
- Edge case coverage (zero amounts, invalid inputs)
- Event emission verification

### Integration Tests
- Multi-contract workflows (agent → swarm → governance)
- Oracle mock testing
- Cross-chain simulation

### Load Tests
- 500+ agent swarm creation
- 1000+ concurrent task executions
- Stress test voting quorum

## Deployment

### Somnia Testnet
```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Deploy to testnet
npm run deploy

# Run sample agents
ts-node scripts/createSampleAgents.ts

# Start frontend
npm run dev:frontend
```

### Production Considerations
1. Multi-sig wallet for contract ownership
2. Timelock for critical parameter changes
3. Emergency pause mechanism
4. Bug bounty program

## Future Enhancements

### Planned Features
1. **Advanced AI**: LLM integration via oracles
2. **Reputation System**: Staking-based identity
3. **Swarm Topologies**: Mesh, ring, tree structures
4. **Cross-Chain Agents**: Deploy on multiple chains
5. **Agent Templates**: Pre-built strategies (DeFi, Gaming, Social)

### Research Directions
- Federated learning for agent collaboration
- MEV-resistant task execution via ZKPs
- Autonomous agent hiring marketplace
- Multi-agent reinforcement learning

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines.

## License

MIT License - see [LICENSE](./LICENSE)
