import fs from 'node:fs';
import path from 'node:path';
import {
  AccountRiskProfile,
  AccountRiskProfileSchema,
  OrderEntity,
  OrderEntitySchema,
  RiskLimitsConfig,
  RiskLimitsConfigSchema,
} from '../shared/schemas/index.js';

export interface StorageState {
  account: AccountRiskProfile;
  orders: OrderEntity[];
  riskLimits: RiskLimitsConfig;
}

const STORAGE_PATH = path.resolve(process.cwd(), '.tmp', 'trading_state.json');

export class StateStore {
  private account: AccountRiskProfile;
  private orders: OrderEntity[] = [];
  private riskLimits: RiskLimitsConfig;

  constructor() {
    // Default Initial State
    this.account = {
      accountId: 'ACC-1001',
      totalBalance: 100000,
      usedMargin: 0,
      availableBalance: 100000,
      maxLeverageLimit: 20,
    };

    this.riskLimits = {
      maxOrderNotional: 50000,
      maxLeverage: 20,
    };

    this.loadStateFromDisk();
  }

  private ensureDirectoryExists(): void {
    const dir = path.dirname(STORAGE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private loadStateFromDisk(): void {
    try {
      this.ensureDirectoryExists();
      if (fs.existsSync(STORAGE_PATH)) {
        const rawData = fs.readFileSync(STORAGE_PATH, 'utf-8');
        const parsed = JSON.parse(rawData);
        
        if (parsed.account) {
          this.account = AccountRiskProfileSchema.parse(parsed.account);
        }
        if (parsed.riskLimits) {
          this.riskLimits = RiskLimitsConfigSchema.parse(parsed.riskLimits);
        }
        if (Array.isArray(parsed.orders)) {
          this.orders = parsed.orders.map((o: unknown) => OrderEntitySchema.parse(o));
        }
      } else {
        this.saveStateToDisk();
      }
    } catch (err) {
      console.warn('⚠️ Warning: Failed to load state from disk, using fresh in-memory state.', err);
      this.saveStateToDisk();
    }
  }

  private saveStateToDisk(): void {
    try {
      this.ensureDirectoryExists();
      const state: StorageState = {
        account: this.account,
        orders: this.orders,
        riskLimits: this.riskLimits,
      };
      fs.writeFileSync(STORAGE_PATH, JSON.stringify(state, null, 2), 'utf-8');
    } catch (err) {
      console.error('❌ Failed to save state to disk:', err);
    }
  }

  public getAccountRiskProfile(): AccountRiskProfile {
    return { ...this.account };
  }

  public getRiskLimits(): RiskLimitsConfig {
    return { ...this.riskLimits };
  }

  public getOrders(): OrderEntity[] {
    return [...this.orders];
  }

  public addOrder(order: OrderEntity): void {
    this.orders.push(order);
    this.saveStateToDisk();
  }

  public reserveMargin(marginAmount: number): void {
    if (marginAmount > this.account.availableBalance) {
      throw new Error(`Insufficient available balance to reserve margin of $${marginAmount}`);
    }
    this.account.usedMargin += marginAmount;
    this.account.availableBalance = this.account.totalBalance - this.account.usedMargin;
    this.saveStateToDisk();
  }

  public resetState(): void {
    this.account = {
      accountId: 'ACC-1001',
      totalBalance: 100000,
      usedMargin: 0,
      availableBalance: 100000,
      maxLeverageLimit: 20,
    };
    this.orders = [];
    this.saveStateToDisk();
  }
}

export const stateStore = new StateStore();
