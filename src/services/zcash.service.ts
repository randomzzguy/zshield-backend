import axios from "axios";
import Client from "bitcoin-core";
import { ZcashRPCConfig, ZcashTransactionInfo } from "../types/zcash.types";

class ZcashService {
  private client: any;
  private lightwalletdUrl: string;

  constructor(config: ZcashRPCConfig, lightwalletdUrl?: string) {
    this.client = new (Client as any)({
      host: config.host,
      port: config.port,
      username: config.username,
      password: config.password,
      timeout: 30000,
    });
    this.lightwalletdUrl = lightwalletdUrl || "http://localhost:9067";
  }

  async getBlockchainInfo() {
    return await this.client.command("getblockchaininfo");
  }

  async getTransaction(txid: string): Promise<ZcashTransactionInfo> {
    return await this.client.command("getrawtransaction", txid, 1);
  }

  async getMempoolTransactions() {
    return await this.client.command("getrawmempool", true);
  }

  async estimateFee(blocks: number = 1) {
    try {
      const feeRate = await this.client.command("estimatefee", blocks);
      return feeRate;
    } catch {
      return 0.0001;
    }
  }

  isShieldedAddress(address: string): boolean {
    return address.startsWith("z") || address.startsWith("u");
  }

  async analyzeTransaction(txid: string) {
    const tx: ZcashTransactionInfo = await this.getTransaction(txid);
    return {
      txid,
      hasShieldedInputs: Array.isArray(tx.vShieldedSpend) && tx.vShieldedSpend.length > 0,
      hasShieldedOutputs: Array.isArray(tx.vShieldedOutput) && tx.vShieldedOutput.length > 0,
      hasTransparentInputs: Array.isArray(tx.vin) && tx.vin.length > 0,
      hasTransparentOutputs: Array.isArray(tx.vout) && tx.vout.length > 0,
      fee: tx.fee || 0.0001,
      timestamp: tx.time || Math.floor(Date.now() / 1000),
      blockHeight: tx.height || 0,
      amount: tx.amount || 0,
    };
  }

  async getAddressTransactions(address: string): Promise<Array<{ txid: string }>> {
    try {
      const txids: string[] = await this.client.command("getaddresstxids", { addresses: [address] });
      return (txids || []).map((txid: string) => ({ txid }));
    } catch {
      return [];
    }
  }

  async getRecentTransactions(address: string, limit: number): Promise<any[]> {
    const list = await this.getAddressTransactions(address);
    const recent = list.slice(-limit);
    const results: any[] = [];
    for (const item of recent) {
      try {
        const analysis = await this.analyzeTransaction(item.txid);
        results.push(analysis);
      } catch {}
    }
    return results;
  }
}

export default ZcashService;