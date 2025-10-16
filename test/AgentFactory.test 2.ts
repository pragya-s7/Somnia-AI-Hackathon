import { expect } from 'chai';
import { ethers } from 'hardhat';
import { Contract, Signer } from 'ethers';

describe('AgentFactory', function () {
  let agentFactory: Contract;
  let swarmCoordinator: Contract;
  let owner: Signer;
  let user1: Signer;
  let user2: Signer;

  const creationFee = ethers.utils.parseEther('0.001');
  const minStakeAmount = ethers.utils.parseEther('0.01');

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy SwarmCoordinator first
    const SwarmCoordinator = await ethers.getContractFactory('SwarmCoordinator');
    swarmCoordinator = await SwarmCoordinator.deploy(
      ethers.constants.AddressZero
    );
    await swarmCoordinator.deployed();

    // Deploy AgentFactory
    const AgentFactory = await ethers.getContractFactory('AgentFactory');
    agentFactory = await AgentFactory.deploy(
      creationFee,
      minStakeAmount,
      swarmCoordinator.address
    );
    await agentFactory.deployed();
  });

  describe('Deployment', function () {
    it('Should set the correct creation fee', async function () {
      expect(await agentFactory.creationFee()).to.equal(creationFee);
    });

    it('Should set the correct min stake amount', async function () {
      expect(await agentFactory.minStakeAmount()).to.equal(minStakeAmount);
    });

    it('Should set the correct swarm coordinator', async function () {
      expect(await agentFactory.swarmCoordinator()).to.equal(
        swarmCoordinator.address
      );
    });
  });

  describe('Agent Creation', function () {
    it('Should create a new agent', async function () {
      const tx = await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });

      const receipt = await tx.wait();
      const event = receipt.events?.find((e: any) => e.event === 'AgentCreated');

      expect(event).to.not.be.undefined;
      expect(event?.args?.owner).to.equal(await user1.getAddress());
      expect(event?.args?.agentType).to.equal('Executor');
    });

    it('Should fail to create agent without sufficient fee', async function () {
      await expect(
        agentFactory.connect(user1).createAgent('Executor', {
          value: ethers.utils.parseEther('0.0001'),
        })
      ).to.be.revertedWith('Insufficient creation fee');
    });

    it('Should create multiple agents in batch', async function () {
      const count = 5;
      const totalFee = creationFee.mul(count);

      const tx = await agentFactory
        .connect(user1)
        .createAgentBatch('Executor', count, { value: totalFee });

      const receipt = await tx.wait();
      const events = receipt.events?.filter(
        (e: any) => e.event === 'AgentCreated'
      );

      expect(events).to.have.lengthOf(count);
    });

    it('Should refund excess payment', async function () {
      const excessFee = creationFee.mul(2);
      const balanceBefore = await user1.getBalance();

      const tx = await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: excessFee });
      const receipt = await tx.wait();

      const balanceAfter = await user1.getBalance();
      const gasCost = receipt.gasUsed.mul(receipt.effectiveGasPrice);

      // Balance should be: balanceBefore - creationFee - gasCost
      expect(balanceAfter).to.be.closeTo(
        balanceBefore.sub(creationFee).sub(gasCost),
        ethers.utils.parseEther('0.0001') // Small margin for gas estimation
      );
    });
  });

  describe('Agent Tracking', function () {
    it('Should track agents by owner', async function () {
      await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });
      await agentFactory
        .connect(user1)
        .createAgent('Leader', { value: creationFee });

      const agents = await agentFactory.getAgentsByOwner(
        await user1.getAddress()
      );
      expect(agents).to.have.lengthOf(2);
    });

    it('Should track agents by type', async function () {
      await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });
      await agentFactory
        .connect(user2)
        .createAgent('Executor', { value: creationFee });

      const agents = await agentFactory.getAgentsByType('Executor');
      expect(agents).to.have.lengthOf(2);
    });

    it('Should get all agents', async function () {
      await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });
      await agentFactory
        .connect(user2)
        .createAgent('Leader', { value: creationFee });

      const agents = await agentFactory.getAllAgents();
      expect(agents).to.have.lengthOf(2);
    });
  });

  describe('Factory Management', function () {
    it('Should update creation fee', async function () {
      const newFee = ethers.utils.parseEther('0.002');
      await agentFactory.setCreationFee(newFee);
      expect(await agentFactory.creationFee()).to.equal(newFee);
    });

    it('Should not allow non-owner to update creation fee', async function () {
      const newFee = ethers.utils.parseEther('0.002');
      await expect(
        agentFactory.connect(user1).setCreationFee(newFee)
      ).to.be.reverted;
    });

    it('Should withdraw accumulated fees', async function () {
      // Create some agents to accumulate fees
      await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });
      await agentFactory
        .connect(user2)
        .createAgent('Executor', { value: creationFee });

      const balanceBefore = await owner.getBalance();
      const contractBalance = await ethers.provider.getBalance(
        agentFactory.address
      );

      const tx = await agentFactory.withdrawFees(await owner.getAddress());
      const receipt = await tx.wait();
      const gasCost = receipt.gasUsed.mul(receipt.effectiveGasPrice);

      const balanceAfter = await owner.getBalance();

      expect(balanceAfter).to.equal(
        balanceBefore.add(contractBalance).sub(gasCost)
      );
    });
  });

  describe('Statistics', function () {
    it('Should return correct factory stats', async function () {
      await agentFactory
        .connect(user1)
        .createAgent('Executor', { value: creationFee });
      await agentFactory
        .connect(user2)
        .createAgent('Leader', { value: creationFee });

      const stats = await agentFactory.getFactoryStats();

      expect(stats._totalAgents).to.equal(2);
      expect(stats._creationFee).to.equal(creationFee);
      expect(stats._minStake).to.equal(minStakeAmount);
      expect(stats._balance).to.equal(creationFee.mul(2));
    });
  });
});
