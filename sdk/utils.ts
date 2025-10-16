/**
 * Utility functions for AgentForge SDK
 */

import fs from 'fs';
import path from 'path';

/**
 * Load contract ABI from artifacts
 * @param contractName Name of the contract
 * @returns Contract ABI
 */
export function loadABI(contractName: string): any[] {
  try {
    const artifactPath = path.join(
      process.cwd(),
      'artifacts',
      'contracts',
      `${contractName}.sol`,
      `${contractName}.json`
    );

    // Check for integration contracts
    if (!fs.existsSync(artifactPath)) {
      const integrationPath = path.join(
        process.cwd(),
        'artifacts',
        'contracts',
        'integrations',
        `${contractName}.sol`,
        `${contractName}.json`
      );

      if (fs.existsSync(integrationPath)) {
        const artifact = JSON.parse(fs.readFileSync(integrationPath, 'utf8'));
        return artifact.abi;
      }
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    return artifact.abi;
  } catch (error) {
    throw new Error(`Failed to load ABI for ${contractName}: ${error}`);
  }
}

/**
 * Format address for display
 * @param address Address to format
 * @param chars Number of characters to show on each side
 * @returns Formatted address
 */
export function formatAddress(address: string, chars: number = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Wait for transaction with timeout
 * @param tx Transaction to wait for
 * @param timeout Timeout in milliseconds
 * @returns Transaction receipt
 */
export async function waitForTransaction(
  tx: any,
  timeout: number = 60000
): Promise<any> {
  return Promise.race([
    tx.wait(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Transaction timeout')), timeout)
    ),
  ]);
}

/**
 * Calculate gas estimation with buffer
 * @param estimatedGas Estimated gas
 * @param bufferPercent Buffer percentage (default 20%)
 * @returns Gas limit with buffer
 */
export function addGasBuffer(
  estimatedGas: any,
  bufferPercent: number = 20
): any {
  return estimatedGas.mul(100 + bufferPercent).div(100);
}

/**
 * Validate Ethereum address
 * @param address Address to validate
 * @returns Whether address is valid
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Validate IPFS hash
 * @param hash Hash to validate
 * @returns Whether hash is valid
 */
export function isValidIPFSHash(hash: string): boolean {
  // CIDv0 starts with Qm and is 46 characters
  // CIDv1 starts with b and varies in length
  return /^Qm[a-zA-Z0-9]{44}$/.test(hash) || /^b[a-zA-Z0-9]+$/.test(hash);
}

/**
 * Sleep for specified milliseconds
 * @param ms Milliseconds to sleep
 * @returns Promise that resolves after sleep
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry async function with exponential backoff
 * @param fn Function to retry
 * @param maxRetries Maximum number of retries
 * @param initialDelay Initial delay in ms
 * @returns Result of function
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        await sleep(delay);
      }
    }
  }

  throw lastError!;
}

/**
 * Format timestamp to readable date
 * @param timestamp Unix timestamp
 * @returns Formatted date string
 */
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString();
}

/**
 * Parse error message from contract revert
 * @param error Error object
 * @returns Parsed error message
 */
export function parseContractError(error: any): string {
  if (error.reason) {
    return error.reason;
  }

  if (error.error && error.error.message) {
    return error.error.message;
  }

  if (error.message) {
    // Extract revert reason from message
    const match = error.message.match(/reason="([^"]+)"/);
    if (match && match[1]) {
      return match[1];
    }
    return error.message;
  }

  return 'Unknown error';
}

/**
 * Convert BigNumber to human-readable string
 * @param value BigNumber value
 * @param decimals Number of decimals
 * @param precision Display precision
 * @returns Formatted string
 */
export function formatBigNumber(
  value: any,
  decimals: number = 18,
  precision: number = 4
): string {
  const divisor = Math.pow(10, decimals);
  const num = Number(value.toString()) / divisor;
  return num.toFixed(precision);
}

/**
 * Generate random agent type for testing
 * @returns Random agent type
 */
export function randomAgentType(): string {
  const types = ['Executor', 'Leader', 'Specialist', 'Analyst', 'Trader'];
  return types[Math.floor(Math.random() * types.length)];
}

/**
 * Generate random memory type for testing
 * @returns Random memory type
 */
export function randomMemoryType(): string {
  const types = ['strategy', 'knowledge', 'experience', 'model', 'pattern'];
  return types[Math.floor(Math.random() * types.length)];
}

/**
 * Check if transaction was successful
 * @param receipt Transaction receipt
 * @returns Whether transaction succeeded
 */
export function isTransactionSuccessful(receipt: any): boolean {
  return receipt.status === 1;
}

/**
 * Get event from receipt
 * @param receipt Transaction receipt
 * @param eventName Event name
 * @returns Event or undefined
 */
export function getEventFromReceipt(receipt: any, eventName: string): any {
  return receipt.events?.find((e: any) => e.event === eventName);
}

/**
 * Calculate quadratic voting weight
 * @param stakeAmount Stake amount
 * @returns Voting weight (square root)
 */
export function calculateVotingWeight(stakeAmount: number): number {
  return Math.floor(Math.sqrt(stakeAmount));
}
