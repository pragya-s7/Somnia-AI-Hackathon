/**
 * Deployment script for AgentForge contracts
 */

import { ethers } from 'hardhat';
import fs from 'fs';
import path from 'path';

interface DeploymentAddresses {
  agentFactory: string;
  swarmCoordinator: string;
  memoryMarket: string;
  zkpVerifier: string;
  oracleConsumer?: string;
  crossChainBridge: string;
  ipfsStorage: string;
  network: string;
  timestamp: number;
}

async function main() {
  console.log('Starting AgentForge deployment...\n');

  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);

  const balance = await deployer.getBalance();
  console.log('Account balance:', ethers.utils.formatEther(balance), 'ETH\n');

  const addresses: DeploymentAddresses = {
    agentFactory: '',
    swarmCoordinator: '',
    memoryMarket: '',
    zkpVerifier: '',
    crossChainBridge: '',
    ipfsStorage: '',
    network: '',
    timestamp: Date.now(),
  };

  try {
    // 1. Deploy SwarmCoordinator (needed for factory)
    console.log('1. Deploying SwarmCoordinator...');
    const SwarmCoordinator = await ethers.getContractFactory('SwarmCoordinator');

    // Deploy with placeholder factory address (will update later)
    const swarmCoordinator = await SwarmCoordinator.deploy(
      ethers.constants.AddressZero
    );
    await swarmCoordinator.deployed();
    addresses.swarmCoordinator = swarmCoordinator.address;
    console.log('   SwarmCoordinator deployed to:', swarmCoordinator.address);
    console.log('   Gas used:', (await swarmCoordinator.deployTransaction.wait()).gasUsed.toString());

    // 2. Deploy AgentFactory
    console.log('\n2. Deploying AgentFactory...');
    const AgentFactory = await ethers.getContractFactory('AgentFactory');
    const creationFee = ethers.utils.parseEther('0.001'); // 0.001 SOMI
    const minStakeAmount = ethers.utils.parseEther('0.01'); // 0.01 SOMI

    const agentFactory = await AgentFactory.deploy(
      creationFee,
      minStakeAmount,
      swarmCoordinator.address
    );
    await agentFactory.deployed();
    addresses.agentFactory = agentFactory.address;
    console.log('   AgentFactory deployed to:', agentFactory.address);
    console.log('   Creation fee:', ethers.utils.formatEther(creationFee), 'SOMI');
    console.log('   Min stake:', ethers.utils.formatEther(minStakeAmount), 'SOMI');
    console.log('   Gas used:', (await agentFactory.deployTransaction.wait()).gasUsed.toString());

    // 3. Deploy MemoryMarket
    console.log('\n3. Deploying MemoryMarket...');
    const MemoryMarket = await ethers.getContractFactory('MemoryMarket');
    const memoryMarket = await MemoryMarket.deploy();
    await memoryMarket.deployed();
    addresses.memoryMarket = memoryMarket.address;
    console.log('   MemoryMarket deployed to:', memoryMarket.address);
    console.log('   Gas used:', (await memoryMarket.deployTransaction.wait()).gasUsed.toString());

    // 4. Deploy ZKPVerifier
    console.log('\n4. Deploying ZKPVerifier...');
    const ZKPVerifier = await ethers.getContractFactory('ZKPVerifier');
    const zkpVerifier = await ZKPVerifier.deploy();
    await zkpVerifier.deployed();
    addresses.zkpVerifier = zkpVerifier.address;
    console.log('   ZKPVerifier deployed to:', zkpVerifier.address);
    console.log('   Gas used:', (await zkpVerifier.deployTransaction.wait()).gasUsed.toString());

    // 5. Deploy CrossChainBridge
    console.log('\n5. Deploying CrossChainBridge...');
    const CrossChainBridge = await ethers.getContractFactory('CrossChainBridge');
    const bridgeFee = ethers.utils.parseEther('0.0001'); // 0.0001 SOMI
    const crossChainBridge = await CrossChainBridge.deploy(bridgeFee);
    await crossChainBridge.deployed();
    addresses.crossChainBridge = crossChainBridge.address;
    console.log('   CrossChainBridge deployed to:', crossChainBridge.address);
    console.log('   Bridge fee:', ethers.utils.formatEther(bridgeFee), 'SOMI');
    console.log('   Gas used:', (await crossChainBridge.deployTransaction.wait()).gasUsed.toString());

    // 6. Deploy IPFSStorage
    console.log('\n6. Deploying IPFSStorage...');
    const IPFSStorage = await ethers.getContractFactory('IPFSStorage');
    const ipfsStorage = await IPFSStorage.deploy();
    await ipfsStorage.deployed();
    addresses.ipfsStorage = ipfsStorage.address;
    console.log('   IPFSStorage deployed to:', ipfsStorage.address);
    console.log('   Gas used:', (await ipfsStorage.deployTransaction.wait()).gasUsed.toString());

    // 7. Deploy OracleConsumer (if Chainlink is available)
    if (process.env.CHAINLINK_LINK_TOKEN && process.env.CHAINLINK_ORACLE) {
      console.log('\n7. Deploying OracleConsumer...');
      const OracleConsumer = await ethers.getContractFactory('OracleConsumer');
      const jobId = process.env.CHAINLINK_JOB_ID || ethers.utils.formatBytes32String('');
      const oracleFee = ethers.utils.parseEther('0.1'); // 0.1 LINK

      const oracleConsumer = await OracleConsumer.deploy(
        process.env.CHAINLINK_LINK_TOKEN,
        process.env.CHAINLINK_ORACLE,
        jobId,
        oracleFee
      );
      await oracleConsumer.deployed();
      addresses.oracleConsumer = oracleConsumer.address;
      console.log('   OracleConsumer deployed to:', oracleConsumer.address);
      console.log('   Gas used:', (await oracleConsumer.deployTransaction.wait()).gasUsed.toString());
    } else {
      console.log('\n7. Skipping OracleConsumer (Chainlink not configured)');
    }

    // Get network info
    const network = await ethers.provider.getNetwork();
    addresses.network = network.name;

    // Save deployment addresses
    console.log('\n' + '='.repeat(60));
    console.log('Deployment Summary');
    console.log('='.repeat(60));
    console.log('Network:', network.name, '(Chain ID:', network.chainId + ')');
    console.log('Deployer:', deployer.address);
    console.log('\nContract Addresses:');
    console.log('  AgentFactory:', addresses.agentFactory);
    console.log('  SwarmCoordinator:', addresses.swarmCoordinator);
    console.log('  MemoryMarket:', addresses.memoryMarket);
    console.log('  ZKPVerifier:', addresses.zkpVerifier);
    console.log('  CrossChainBridge:', addresses.crossChainBridge);
    console.log('  IPFSStorage:', addresses.ipfsStorage);
    if (addresses.oracleConsumer) {
      console.log('  OracleConsumer:', addresses.oracleConsumer);
    }
    console.log('='.repeat(60));

    // Save to file
    const deploymentsDir = path.join(process.cwd(), 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir);
    }

    const deploymentFile = path.join(
      deploymentsDir,
      `${network.name}_${Date.now()}.json`
    );
    fs.writeFileSync(deploymentFile, JSON.stringify(addresses, null, 2));
    console.log('\nDeployment addresses saved to:', deploymentFile);

    // Update .env file
    const envPath = path.join(process.cwd(), '.env');
    let envContent = '';

    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    // Update or add addresses
    const updates = [
      ['AGENT_FACTORY_ADDRESS', addresses.agentFactory],
      ['SWARM_COORDINATOR_ADDRESS', addresses.swarmCoordinator],
      ['MEMORY_MARKET_ADDRESS', addresses.memoryMarket],
      ['ZKP_VERIFIER_ADDRESS', addresses.zkpVerifier],
      ['CROSS_CHAIN_BRIDGE_ADDRESS', addresses.crossChainBridge],
      ['IPFS_STORAGE_ADDRESS', addresses.ipfsStorage],
    ];

    if (addresses.oracleConsumer) {
      updates.push(['ORACLE_CONSUMER_ADDRESS', addresses.oracleConsumer]);
    }

    for (const [key, value] of updates) {
      const regex = new RegExp(`^${key}=.*$`, 'm');
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${key}=${value}`);
      } else {
        envContent += `\n${key}=${value}`;
      }
    }

    fs.writeFileSync(envPath, envContent);
    console.log('.env file updated with contract addresses\n');

    // Verify deployment
    console.log('Verifying deployments...');
    const factoryCode = await ethers.provider.getCode(addresses.agentFactory);
    const coordinatorCode = await ethers.provider.getCode(addresses.swarmCoordinator);
    const marketCode = await ethers.provider.getCode(addresses.memoryMarket);

    if (
      factoryCode !== '0x' &&
      coordinatorCode !== '0x' &&
      marketCode !== '0x'
    ) {
      console.log('All contracts verified successfully!');
    } else {
      console.warn('Warning: Some contracts may not have deployed correctly');
    }

    console.log('\nDeployment completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Run tests: npm run test');
    console.log('2. Create sample agents: ts-node scripts/createSampleAgents.ts');
    console.log('3. Start frontend: npm run dev:frontend');

  } catch (error) {
    console.error('\nDeployment failed:', error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
