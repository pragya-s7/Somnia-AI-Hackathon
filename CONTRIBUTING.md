# Contributing to AgentForge

Thank you for your interest in contributing to AgentForge! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Setup](#development-setup)
4. [Project Structure](#project-structure)
5. [Coding Standards](#coding-standards)
6. [Testing](#testing)
7. [Submitting Changes](#submitting-changes)
8. [Community](#community)

## Code of Conduct

Be respectful, collaborative, and constructive. We're building the future of decentralized AI together.

## Getting Started

### Prerequisites

- Node.js v18+
- npm or yarn
- Hardhat
- MetaMask or similar Web3 wallet
- Somnia Testnet SOMI tokens (request via [Telegram](https://t.me/SomniaDevs))

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/agentforge.git
cd agentforge

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your configuration

# Compile contracts
npm run compile

# Run tests
npm run test
```

## Development Setup

### Smart Contracts

1. **Write contracts** in `contracts/` directory
2. **Follow Solidity style guide**: Use NatSpec comments, explicit visibility
3. **Test thoroughly**: Unit tests in `test/`
4. **Optimize gas**: Use events over storage when possible

### SDK

1. **TypeScript strict mode**: Enable in `tsconfig.json`
2. **Consistent API**: Follow existing manager patterns
3. **Error handling**: Use try-catch, provide meaningful errors
4. **Documentation**: JSDoc comments for all public methods

### Frontend

1. **Next.js best practices**: Use React hooks, server-side rendering
2. **Tailwind CSS**: Use utility classes, follow design system
3. **Accessibility**: ARIA labels, keyboard navigation
4. **Performance**: Code splitting, lazy loading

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
│       ├── CrossChainBridge.sol
│       └── IPFSStorage.sol
├── sdk/                    # TypeScript SDK
│   ├── index.ts
│   ├── agentForge.ts
│   ├── agent.ts
│   ├── swarm.ts
│   ├── memory.ts
│   ├── ipfs.ts
│   ├── types.ts
│   └── utils.ts
├── scripts/                # Deployment and utility scripts
│   ├── deploy.ts
│   └── createSampleAgents.ts
├── test/                   # Contract tests
│   ├── Agent.test.ts
│   └── AgentFactory.test.ts
├── frontend/               # Next.js dashboard
│   ├── pages/
│   ├── components/
│   ├── styles/
│   └── public/
├── docs/                   # Documentation
├── deployments/            # Deployment artifacts
└── circuits/               # ZKP circuits (Circom)
```

## Coding Standards

### Solidity

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyContract
 * @dev Description of what this contract does
 * @notice User-facing description
 */
contract MyContract is Ownable {
    // State variables
    uint256 public counter;

    // Events
    event CounterIncremented(uint256 newValue);

    /**
     * @dev Constructor description
     * @param _initialValue Initial counter value
     */
    constructor(uint256 _initialValue) Ownable(msg.sender) {
        counter = _initialValue;
    }

    /**
     * @dev Increment counter
     * @notice Increments the counter by 1
     */
    function increment() external {
        counter++;
        emit CounterIncremented(counter);
    }
}
```

### TypeScript

```typescript
/**
 * Description of what this function does
 * @param param1 Description of param1
 * @param param2 Description of param2
 * @returns Description of return value
 */
export async function myFunction(
  param1: string,
  param2: number
): Promise<string> {
  // Implementation
  return result;
}
```

### Naming Conventions

- **Contracts**: PascalCase (e.g., `AgentFactory`)
- **Functions**: camelCase (e.g., `createAgent`)
- **Variables**: camelCase (e.g., `agentCount`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_AGENTS`)
- **Events**: PascalCase (e.g., `AgentCreated`)

## Testing

### Unit Tests

```bash
# Run all tests
npm run test

# Run specific test file
npx hardhat test test/Agent.test.ts

# Run with coverage
npm run coverage
```

### Writing Tests

```typescript
import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('MyContract', function () {
  let contract: Contract;
  let owner: Signer;
  let user: Signer;

  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();
    const MyContract = await ethers.getContractFactory('MyContract');
    contract = await MyContract.deploy(100);
    await contract.deployed();
  });

  it('Should increment counter', async function () {
    await contract.increment();
    expect(await contract.counter()).to.equal(101);
  });

  it('Should emit event', async function () {
    await expect(contract.increment())
      .to.emit(contract, 'CounterIncremented')
      .withArgs(101);
  });
});
```

### Load Testing

For swarm/agent load tests:

```bash
# Create 100 agents and test throughput
ts-node test/loadTests/swarmLoad.ts
```

## Submitting Changes

### Branching Strategy

- `main`: Stable, production-ready code
- `develop`: Integration branch for features
- `feature/your-feature`: Feature branches
- `fix/bug-description`: Bug fix branches

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add memory reputation system
fix: resolve voting power calculation bug
docs: update SDK usage examples
test: add SwarmCoordinator governance tests
refactor: optimize gas usage in AgentFactory
```

### Pull Request Process

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Make changes**: Follow coding standards
4. **Add tests**: Ensure new code is tested
5. **Run tests**: `npm run test`
6. **Commit changes**: `git commit -m 'feat: add amazing feature'`
7. **Push to branch**: `git push origin feature/amazing-feature`
8. **Open Pull Request**: Describe changes, link issues

### PR Checklist

- [ ] Code follows project style guidelines
- [ ] Tests added/updated and passing
- [ ] Documentation updated (README, ARCHITECTURE, inline comments)
- [ ] No breaking changes (or clearly documented)
- [ ] Gas optimization considered (for contract changes)
- [ ] Security implications reviewed

## Code Review Process

1. **Automated checks**: Tests, linting, gas report
2. **Peer review**: At least one maintainer approval required
3. **Feedback**: Address comments, iterate
4. **Merge**: Squash and merge to `develop`

## Community

### Communication Channels

- **GitHub Discussions**: General questions, ideas
- **GitHub Issues**: Bug reports, feature requests
- **Telegram**: [SomniaDevs](https://t.me/SomniaDevs)
- **Twitter**: [@AgentForgeAI](https://twitter.com/AgentForgeAI)

### Reporting Bugs

Use the [GitHub issue template](https://github.com/your-username/agentforge/issues/new):

```markdown
**Description**
Clear description of the bug

**Steps to Reproduce**
1. Deploy contract
2. Call function X
3. Observe error Y

**Expected Behavior**
What should happen

**Actual Behavior**
What actually happens

**Environment**
- Node.js version: 18.x
- Hardhat version: 2.19.x
- Network: Somnia Testnet
```

### Feature Requests

Include:
- **Use case**: Why is this needed?
- **Proposal**: How should it work?
- **Alternatives**: Other approaches considered?

## Development Workflow

### 1. Smart Contract Development

```bash
# Edit contract
vim contracts/MyNewContract.sol

# Compile
npm run compile

# Write tests
vim test/MyNewContract.test.ts

# Run tests
npm run test

# Deploy to local network
npx hardhat node
npm run deploy:local

# Deploy to testnet
npm run deploy
```

### 2. SDK Development

```bash
# Edit SDK
vim sdk/myNewManager.ts

# Update types
vim sdk/types.ts

# Test integration
ts-node scripts/testSDK.ts

# Build
npm run build
```

### 3. Frontend Development

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build
```

## Performance Guidelines

### Gas Optimization

- **Batch operations**: Create multiple agents in one tx
- **Use events**: Store historical data in events, not storage
- **Pack structs**: Fit variables in 256-bit slots
- **Minimize SLOAD**: Cache storage reads in memory

### Frontend Performance

- **Code splitting**: Lazy load components
- **Memoization**: Use `useMemo`, `useCallback`
- **Virtual scrolling**: For large agent lists
- **Debounce**: User input, API calls

## Security Best Practices

### Smart Contracts

- **Access control**: Use OpenZeppelin's `Ownable`, role-based permissions
- **Reentrancy guard**: Protect financial functions
- **Input validation**: Check all parameters
- **Overflow protection**: Solidity 0.8.x handles this
- **External calls**: Follow Checks-Effects-Interactions pattern

### SDK/Frontend

- **Private key security**: Never log or expose keys
- **Input sanitization**: Validate user input
- **HTTPS**: All API calls over secure connections
- **Rate limiting**: Prevent abuse

## Versioning

We use [Semantic Versioning](https://semver.org/):

- **MAJOR**: Incompatible API changes
- **MINOR**: Backwards-compatible functionality
- **PATCH**: Backwards-compatible bug fixes

Example: `v1.2.3`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

Open a [GitHub Discussion](https://github.com/your-username/agentforge/discussions) or reach out on [Telegram](https://t.me/SomniaDevs).

---

**Thank you for contributing to AgentForge!** Together, we're building the infrastructure for autonomous AI on Somnia.
