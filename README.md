# AgentForge: Autonomous AI Agent Swarms on Somnia

A modular, open-source framework for deploying and managing swarms of autonomous AI agents on the Somnia Blockchain. Built for the Somnia AI Hackathon 2025 - Infra Agents Track.

## Overview

AgentForge leverages Somnia's extreme scalability (1M+ TPS) and sub-second finality to enable real-time, high-frequency agent interactions. The framework provides reusable infrastructure for building agentic dApps with features like:

- **Swarm Hierarchies**: Dynamic leader-specialist structures for task delegation
- **On-Chain Governance**: Quadratic voting using staked SOMI tokens
- **Privacy-Preserving Computations**: ZK-proofs to protect sensitive logic
- **Memory Markets**: Agent knowledge sharing via an on-chain marketplace
- **Cross-Chain Sync**: Bridge data from 55+ EVM chains

## Architecture

```
[User] --> [SDK (TS)] --> [AgentFactory Contract] --> Deploy Agents
Agents <--> [SwarmCoordinator] (Events/Voting)
Agents --> [Oracle] (External AI/Data)
Agents <--> [MemoryMarket] (Trade Memories)
[ZKPs] --> Private Logic
[Frontend Dashboard] <-- Websocket (Monitor)
```

### Layer 1: Core Contracts
- `AgentFactory`: Deploys new agents
- `SwarmCoordinator`: Manages hierarchies and voting
- `MemoryMarket`: NFT-like marketplace for agent memories
- `ZKPVerifier`: Integrates zk-SNARKs for private computations

### Layer 2: SDK
- TypeScript CLI and API for spawning agents and monitoring swarms

### Layer 3: Frontend
- Real-time dashboard for agent performance and governance metrics

## Use Cases

- **DeFi**: Yield optimization, arbitrage execution, automated strategies
- **Gaming**: Adaptive NPCs, procedural world generation
- **Social**: Sentiment analysis, content moderation

## Prerequisites

- Node.js v18+
- Hardhat
- Wallet with testnet SOMI (request via [Telegram faucet](https://t.me/SomniaDevs))
- Optional: Circom for ZKP circuit generation

## Installation

```bash
# Clone the repository
git clone https://github.com/your-username/agentforge.git
cd agentforge

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your private key and configuration
```

## Quick Start

### 1. Compile Contracts

```bash
npm run compile
```

### 2. Run Tests

```bash
npm run test
```

### 3. Deploy to Somnia Testnet

```bash
npm run deploy
```

### 4. Run the Frontend Dashboard

```bash
npm run dev:frontend
```

Visit `http://localhost:3000` to see the dashboard.

## Project Structure

```
agentforge/
├── contracts/              # Solidity smart contracts
│   ├── Agent.sol
│   ├── AgentFactory.sol
│   ├── SwarmCoordinator.sol
│   ├── MemoryMarket.sol
│   ├── ZKPVerifier.sol
│   └── integrations/
│       ├── OracleConsumer.sol
│       └── CrossChainBridge.sol
├── scripts/               # Deployment scripts
│   └── deploy.ts
├── test/                  # Contract tests
├── sdk/                   # TypeScript SDK
│   ├── index.ts
│   ├── agent.ts
│   ├── swarm.ts
│   └── memory.ts
├── frontend/              # Next.js dashboard
│   ├── pages/
│   ├── components/
│   └── styles/
├── circuits/              # ZKP circuits (Circom)
└── docs/                  # Documentation
```

## SDK Usage

```typescript
import { AgentForge } from './sdk';

// Initialize SDK
const forge = new AgentForge({
  rpcUrl: process.env.SOMNIA_RPC_URL,
  privateKey: process.env.PRIVATE_KEY
});

// Deploy a swarm
const swarm = await forge.deploySwarm({
  numAgents: 10,
  agentType: 'Executor',
  initialStake: '1000'
});

// Propose a task
await swarm.proposeTask('Optimize yield for USDC pool');

// Monitor swarm events
swarm.on('TaskExecuted', (event) => {
  console.log('Task completed:', event);
});
```

## Smart Contract Interactions

### Deploy an Agent

```solidity
AgentFactory factory = AgentFactory(FACTORY_ADDRESS);
address newAgent = factory.createAgent("Executor");
```

### Vote on Proposals

```solidity
SwarmCoordinator coordinator = SwarmCoordinator(COORDINATOR_ADDRESS);
coordinator.vote(proposalId, 1); // 1 = support
```

### Trade Memories

```solidity
MemoryMarket market = MemoryMarket(MARKET_ADDRESS);
market.buyMemory(tokenId, { value: price });
```

## Advanced Features

### Zero-Knowledge Proofs

Generate circuits using Circom:

```bash
cd circuits
circom agent_strategy.circom --r1cs --wasm --sym
```

Integrate proofs in your agent logic to keep strategies private.

### Oracle Integration

Fetch external AI outputs via Chainlink:

```solidity
OracleConsumer consumer = OracleConsumer(ORACLE_ADDRESS);
consumer.requestAIOutput("getYieldPrediction", params);
```

### Cross-Chain Bridge

Sync data from other EVM chains:

```solidity
CrossChainBridge bridge = CrossChainBridge(BRIDGE_ADDRESS);
bridge.syncDataFromPolygon(dataHash);
```

## Testing

Run unit tests:

```bash
npm run test
```

Run load tests (500+ agents):

```bash
npm run test:load
```

Generate coverage report:

```bash
npm run coverage
```

## Gas Optimization

AgentForge leverages Somnia's ultra-low gas fees. Typical costs:
- Deploy agent: ~0.0001 SOMI
- Execute task: ~0.00005 SOMI
- Vote on proposal: ~0.00003 SOMI

## Security

- All contracts use OpenZeppelin libraries
- ZKPs prevent front-running on sensitive operations
- Quadratic voting prevents governance attacks
- Comprehensive test coverage

## Roadmap

- [x] Core contract implementation
- [x] TypeScript SDK
- [x] Frontend dashboard
- [ ] ZKP circuit optimization
- [ ] Multi-chain oracle aggregation
- [ ] Agent reputation system
- [ ] Advanced swarm topologies (mesh, ring)

## Contributing

Contributions welcome! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

MIT License - see [LICENSE](./LICENSE) for details.

## Acknowledgments

Built for the Somnia AI Hackathon 2025. Special thanks to the Somnia team for their support and the incredible infrastructure.

## Contact

- GitHub: [@your-username](https://github.com/your-username)
- Telegram: [@your-handle](https://t.me/SomniaDevs)
- Twitter: [@your-handle](https://twitter.com/your-handle)

---

**5x EthDenver Winner | Building the Future of Autonomous AI on Somnia**
