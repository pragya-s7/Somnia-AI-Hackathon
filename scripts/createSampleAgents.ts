/**
 * Script to create sample agents and demonstrate AgentForge functionality
 */

import { AgentForge } from '../sdk';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  console.log('Creating sample agents for AgentForge demo...\n');

  // Initialize SDK
  const forge = new AgentForge({
    rpcUrl: process.env.SOMNIA_RPC_URL || 'https://testnet.somnia.network/rpc',
    privateKey: process.env.PRIVATE_KEY || '',
    factoryAddress: process.env.AGENT_FACTORY_ADDRESS,
    coordinatorAddress: process.env.SWARM_COORDINATOR_ADDRESS,
    memoryMarketAddress: process.env.MEMORY_MARKET_ADDRESS,
    zkpVerifierAddress: process.env.ZKP_VERIFIER_ADDRESS,
  });

  try {
    // Get wallet info
    const balance = await forge.getBalance();
    const network = await forge.getNetwork();

    console.log('Network:', network.name, '(Chain ID:', network.chainId + ')');
    console.log('Wallet balance:', balance, 'ETH\n');

    // 1. Deploy a swarm of DeFi trading agents
    console.log('1. Deploying DeFi trading swarm...');
    const defiSwarm = await forge.deploySwarm({
      numAgents: 5,
      agentType: 'Executor',
      initialStake: '0.01',
      swarmType: 'DeFi-Trading',
    });

    console.log('   Swarm ID:', defiSwarm.swarmId.toString());
    console.log('   Leader:', defiSwarm.leader);
    console.log('   Members:', defiSwarm.members.length);

    // 2. Create a governance proposal
    console.log('\n2. Creating governance proposal...');
    const proposalId = await forge.createProposal(
      'Optimize yield for USDC pool on Compound',
      'yield-optimization'
    );
    console.log('   Proposal ID:', proposalId);

    // 3. Register agents and vote
    console.log('\n3. Registering agents and voting...');
    for (const agent of defiSwarm.members) {
      await forge.swarmManager.registerAgent(agent);
      console.log('   Registered agent:', agent);

      // Vote (alternate support/oppose for demo)
      const support = defiSwarm.members.indexOf(agent) % 2 === 0;
      await forge.vote(proposalId, support);
      console.log(`   Voted ${support ? 'FOR' : 'AGAINST'}`);
    }

    // 4. Execute tasks on agents
    console.log('\n4. Executing tasks on agents...');
    for (let i = 0; i < 3; i++) {
      const agent = defiSwarm.members[i];
      await forge.executeTask(agent, 'Analyze arbitrage opportunity: ETH/USDC');
      console.log(`   Task executed on agent ${i + 1}`);
    }

    // 5. Create memory NFTs
    console.log('\n5. Creating memory NFTs...');
    const memories = [];

    const memory1 = await forge.mintMemory(
      'QmStrategyHash123...',
      'strategy',
      '0.1',
      'ipfs://QmMetadataHash1...'
    );
    memories.push(memory1);
    console.log('   Memory 1 (strategy) minted:', memory1);

    const memory2 = await forge.mintMemory(
      'QmKnowledgeHash456...',
      'knowledge',
      '0.05',
      'ipfs://QmMetadataHash2...'
    );
    memories.push(memory2);
    console.log('   Memory 2 (knowledge) minted:', memory2);

    // 6. List memories for sale
    console.log('\n6. Listing memories on marketplace...');
    for (const memoryId of memories) {
      const memory = await forge.memoryManager.getMemory(memoryId);
      const price = memory.price;
      await forge.memoryManager.listMemory(memoryId, price.toString());
      console.log(`   Listed memory ${memoryId} for ${price} ETH`);
    }

    // 7. Get statistics
    console.log('\n7. Getting statistics...');

    const agentStats = await forge.getAgentStats(defiSwarm.leader);
    console.log('   Leader agent stats:');
    console.log('     Type:', agentStats.agentType);
    console.log('     Reputation:', agentStats.reputation.toString());
    console.log('     Tasks completed:', agentStats.tasksCompleted.toString());
    console.log('     Is active:', agentStats.isActive);

    const marketStats = await forge.memoryManager.getMarketStats();
    console.log('   Memory market stats:');
    console.log('     Total memories:', marketStats.totalMemories);
    console.log('     Total volume:', marketStats.totalVolume, 'ETH');
    console.log('     Marketplace fee:', marketStats.marketplaceFee, 'bps');

    console.log('\n' + '='.repeat(60));
    console.log('Sample agents created successfully!');
    console.log('='.repeat(60));
    console.log('\nSwarm ID:', defiSwarm.swarmId.toString());
    console.log('Proposal ID:', proposalId);
    console.log('Memory IDs:', memories.join(', '));
    console.log('\nYou can now interact with these agents through the dashboard.');

  } catch (error: any) {
    console.error('\nError creating sample agents:', error.message);
    process.exit(1);
  }

  // Cleanup
  forge.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
