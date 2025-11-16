export interface ZcashRPCConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface ZcashTransactionInfo {
  txid: string;
  vShieldedSpend?: unknown[];
  vShieldedOutput?: unknown[];
  vin?: unknown[];
  vout?: unknown[];
  fee?: number;
  time?: number;
  height?: number;
  amount?: number;
}