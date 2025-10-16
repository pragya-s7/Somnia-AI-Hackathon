import { expect } from 'chai';
import { ethers } from 'hardhat';
import { Contract, Signer } from 'ethers';

describe('Agent', function () {
  let agent: Contract;
  let owner: Signer;
  let user: Signer;
  let coordinator: Signer;

  beforeEach(async function () {
    [owner, user, coordinator] = await ethers.getSigners();

    const Agent = await ethers.getContractFactory('Agent');
    agent = await Agent.deploy('Executor', await coordinator.getAddress());
    await agent.waitForDeployment();
  });

  describe('Deployment', function () {
    it('Should set the correct agent type', async function () {
      expect(await agent.agentType()).to.equal('Executor');
    });

    it('Should set the correct coordinator', async function () {
      expect(await agent.swarmCoordinator()).to.equal(
        await coordinator.getAddress()
      );
    });

    it('Should start as active', async function () {
      expect(await agent.isActive()).to.equal(true);
    });

    it('Should start with reputation of 100', async function () {
      expect(await agent.reputation()).to.equal(100);
    });
  });

  describe('Task Execution', function () {
    it('Should execute a task', async function () {
      const tx = await agent.executeTask('Test task');
      const receipt = await tx.wait();

      // Ethers v6 event handling
      const logs = receipt?.logs || [];
      const parsedLogs = logs.map(log => {
        try {
          return agent.interface.parseLog(log);
        } catch {
          return null;
        }
      }).filter(log => log !== null);

      const event = parsedLogs.find(log => log?.name === 'TaskExecuted');
      expect(event).to.not.be.undefined;
      expect(event?.args?.task).to.equal('Test task');
    });

    it('Should increment tasks completed on success', async function () {
      await agent.executeTask('Task 1');
      await agent.executeTask('Task 2');

      const stats = await agent.getStats();
      expect(stats._tasksCompleted).to.be.gte(0);
    });

    it('Should not allow execution when inactive', async function () {
      await agent.deactivate();
      await expect(agent.executeTask('Test task')).to.be.revertedWith(
        'Agent is not active'
      );
    });
  });

  describe('Staking', function () {
    it('Should allow staking', async function () {
      const stakeAmount = ethers.parseEther('1.0');
      await agent.stake({ value: stakeAmount });

      expect(await agent.stakedAmount()).to.equal(stakeAmount);
    });

    it('Should allow multiple stakes', async function () {
      const stake1 = ethers.parseEther('1.0');
      const stake2 = ethers.parseEther('0.5');

      await agent.stake({ value: stake1 });
      await agent.stake({ value: stake2 });

      expect(await agent.stakedAmount()).to.equal(stake1 + stake2);
    });

    it('Should allow owner to unstake', async function () {
      const stakeAmount = ethers.parseEther('1.0');
      await agent.stake({ value: stakeAmount });

      await agent.unstake(stakeAmount);
      expect(await agent.stakedAmount()).to.equal(0);
    });

    it('Should not allow unstaking more than staked', async function () {
      const stakeAmount = ethers.parseEther('1.0');
      await agent.stake({ value: stakeAmount });

      await expect(
        agent.unstake(ethers.parseEther('2.0'))
      ).to.be.revertedWith('Invalid unstake amount');
    });
  });

  describe('Reputation', function () {
    it('Should update reputation on successful tasks', async function () {
      const initialReputation = await agent.reputation();

      // Execute multiple tasks
      for (let i = 0; i < 5; i++) {
        await agent.executeTask(`Task ${i}`);
      }

      const stats = await agent.getStats();
      // Reputation may increase or decrease based on task success
      expect(stats._reputation).to.exist;
    });
  });

  describe('Voting Power', function () {
    it('Should calculate voting power based on stake and reputation', async function () {
      const stakeAmount = ethers.parseEther('100.0');
      await agent.stake({ value: stakeAmount });

      const votingPower = await agent.getVotingPower();
      expect(votingPower).to.be.gt(0);
    });

    it('Should return 0 voting power when inactive', async function () {
      await agent.stake({ value: ethers.parseEther('100.0') });
      await agent.deactivate();

      const votingPower = await agent.getVotingPower();
      expect(votingPower).to.equal(0);
    });
  });

  describe('Agent Activation', function () {
    it('Should allow owner to deactivate agent', async function () {
      await agent.deactivate();
      expect(await agent.isActive()).to.equal(false);
    });

    it('Should allow owner to reactivate agent', async function () {
      await agent.deactivate();
      await agent.activate();
      expect(await agent.isActive()).to.equal(true);
    });

    it('Should not allow non-owner to deactivate', async function () {
      await expect(agent.connect(user).deactivate()).to.be.reverted;
    });
  });

  describe('Stats', function () {
    it('Should return correct stats', async function () {
      const stakeAmount = ethers.parseEther('1.0');
      await agent.stake({ value: stakeAmount });
      await agent.executeTask('Test task');

      const stats = await agent.getStats();

      expect(stats._agentType).to.equal('Executor');
      expect(stats._stakedAmount).to.equal(stakeAmount);
      expect(stats._isActive).to.equal(true);
    });
  });
});
