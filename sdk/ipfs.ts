/**
 * IPFS Manager - handles IPFS storage interactions
 */

import { create, IPFSHTTPClient } from 'ipfs-http-client';
import { IPFSConfig } from './types';

export class IPFSManager {
  private client: IPFSHTTPClient;

  constructor(config: IPFSConfig) {
    const auth = config.projectId && config.projectSecret
      ? 'Basic ' + Buffer.from(config.projectId + ':' + config.projectSecret).toString('base64')
      : undefined;

    this.client = create({
      host: config.host,
      port: config.port,
      protocol: config.protocol as any,
      headers: auth ? { authorization: auth } : undefined,
    });
  }

  /**
   * Add data to IPFS
   * @param data Data to add (string, object, or buffer)
   * @returns IPFS hash (CID)
   */
  async add(data: any): Promise<string> {
    try {
      let content: string;

      if (typeof data === 'string') {
        content = data;
      } else if (Buffer.isBuffer(data)) {
        content = data.toString();
      } else {
        content = JSON.stringify(data);
      }

      const result = await this.client.add(content);
      return result.path;
    } catch (error) {
      throw new Error(`Failed to add to IPFS: ${error}`);
    }
  }

  /**
   * Get data from IPFS
   * @param hash IPFS hash (CID)
   * @param parseJSON Whether to parse as JSON
   * @returns Retrieved data
   */
  async get(hash: string, parseJSON: boolean = true): Promise<any> {
    try {
      const chunks: Uint8Array[] = [];

      for await (const chunk of this.client.cat(hash)) {
        chunks.push(chunk);
      }

      const data = Buffer.concat(chunks).toString();

      if (parseJSON) {
        try {
          return JSON.parse(data);
        } catch {
          return data;
        }
      }

      return data;
    } catch (error) {
      throw new Error(`Failed to get from IPFS: ${error}`);
    }
  }

  /**
   * Add agent configuration to IPFS
   * @param config Agent configuration object
   * @returns IPFS hash
   */
  async addAgentConfig(config: any): Promise<string> {
    const configData = {
      type: 'agentConfig',
      version: '1.0',
      timestamp: Date.now(),
      config,
    };

    return this.add(configData);
  }

  /**
   * Add swarm configuration to IPFS
   * @param config Swarm configuration object
   * @returns IPFS hash
   */
  async addSwarmConfig(config: any): Promise<string> {
    const configData = {
      type: 'swarmConfig',
      version: '1.0',
      timestamp: Date.now(),
      config,
    };

    return this.add(configData);
  }

  /**
   * Add memory data to IPFS
   * @param memoryData Memory data object
   * @returns IPFS hash
   */
  async addMemoryData(memoryData: any): Promise<string> {
    const data = {
      type: 'memory',
      version: '1.0',
      timestamp: Date.now(),
      data: memoryData,
    };

    return this.add(data);
  }

  /**
   * Add AI model reference to IPFS
   * @param modelData Model data object
   * @returns IPFS hash
   */
  async addModelData(modelData: any): Promise<string> {
    const data = {
      type: 'aiModel',
      version: '1.0',
      timestamp: Date.now(),
      model: modelData,
    };

    return this.add(data);
  }

  /**
   * Pin data to ensure persistence
   * @param hash IPFS hash to pin
   * @returns Pin result
   */
  async pin(hash: string): Promise<any> {
    try {
      return await this.client.pin.add(hash);
    } catch (error) {
      throw new Error(`Failed to pin to IPFS: ${error}`);
    }
  }

  /**
   * Unpin data
   * @param hash IPFS hash to unpin
   * @returns Unpin result
   */
  async unpin(hash: string): Promise<any> {
    try {
      return await this.client.pin.rm(hash);
    } catch (error) {
      throw new Error(`Failed to unpin from IPFS: ${error}`);
    }
  }

  /**
   * Get IPFS node status
   * @returns Node status
   */
  async getStatus(): Promise<any> {
    try {
      return await this.client.id();
    } catch (error) {
      throw new Error(`Failed to get IPFS status: ${error}`);
    }
  }
}
