import { describe, expect, it, vi, beforeEach } from "vitest";

// Interfaces for type safety
interface ClarityResponse<T> {
  ok: boolean;
  value: T | number; // number for error codes
}

interface MintRecord {
  amount: number;
  recipient: string;
  metadata: string;
  timestamp: number;
}

interface ContractState {
  balances: Map<string, number>;
  minters: Map<string, boolean>;
  mintRecords: Map<number, MintRecord>;
  totalSupply: number;
  paused: boolean;
  admin: string;
  mintCounter: number;
}

// Mock contract implementation
class TokenManagerMock {
  private state: ContractState = {
    balances: new Map(),
    minters: new Map([["deployer", true]]),
    mintRecords: new Map(),
    totalSupply: 0,
    paused: false,
    admin: "deployer",
    mintCounter: 0,
  };

  private MAX_METADATA_LEN = 500;
  private MAX_SUPPLY = 1000000000;
  private ERR_UNAUTHORIZED = 100;
  private ERR_PAUSED = 101;
  private ERR_INVALID_AMOUNT = 102;
  private ERR_INVALID_RECIPIENT = 103;
  private ERR_INVALID_MINTER = 104;
  private ERR_ALREADY_REGISTERED = 105;
  private ERR_METADATA_TOO_LONG = 106;
  private ERR_INSUFFICIENT_BALANCE = 107;
  private ERR_INVALID_METADATA = 109;

  getName(): ClarityResponse<string> {
    return { ok: true, value: "LanguageToken" };
  }

  getSymbol(): ClarityResponse<string> {
    return { ok: true, value: "LT" };
  }

  getDecimals(): ClarityResponse<number> {
    return { ok: true, value: 6 };
  }

  getTotalSupply(): ClarityResponse<number> {
    return { ok: true, value: this.state.totalSupply };
  }

  getBalance(account: string): ClarityResponse<number> {
    return { ok: true, value: this.state.balances.get(account) ?? 0 };
  }

  getMintRecord(tokenId: number): ClarityResponse<MintRecord | null> {
    return { ok: true, value: this.state.mintRecords.get(tokenId) ?? null };
  }

  isMinter(account: string): ClarityResponse<boolean> {
    return { ok: true, value: this.state.minters.get(account) ?? false };
  }

  isPaused(): ClarityResponse<boolean> {
    return { ok: true, value: this.state.paused };
  }

  getAdmin(): ClarityResponse<string> {
    return { ok: true, value: this.state.admin };
  }

  getMintCounter(): ClarityResponse<number> {
    return { ok: true, value: this.state.mintCounter };
  }

  setAdmin(caller: string, newAdmin: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.admin = newAdmin;
    return { ok: true, value: true };
  }

  pauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = true;
    return { ok: true, value: true };
  }

  unpauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = false;
    return { ok: true, value: true };
  }

  addMinter(caller: string, minter: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    if (this.state.minters.has(minter)) {
      return { ok: false, value: this.ERR_ALREADY_REGISTERED };
    }
    this.state.minters.set(minter, true);
    return { ok: true, value: true };
  }

  removeMinter(caller: string, minter: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.minters.set(minter, false);
    return { ok: true, value: true };
  }

  mint(caller: string, amount: number, recipient: string, metadata: string): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (!this.state.minters.get(caller)) {
      return { ok: false, value: this.ERR_INVALID_MINTER };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    if (recipient === "deployer") {
      return { ok: false, value: this.ERR_INVALID_RECIPIENT };
    }
    if (metadata.length > this.MAX_METADATA_LEN) {
      return { ok: false, value: this.ERR_METADATA_TOO_LONG };
    }
    if (metadata.length === 0) {
      return { ok: false, value: this.ERR_INVALID_METADATA };
    }
    if (this.state.totalSupply + amount > this.MAX_SUPPLY) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    const currentBalance = this.state.balances.get(recipient) ?? 0;
    this.state.balances.set(recipient, currentBalance + amount);
    this.state.totalSupply += amount;
    const tokenId = this.state.mintCounter + 1;
    this.state.mintRecords.set(tokenId, {
      amount,
      recipient,
      metadata,
      timestamp: Date.now(),
    });
    this.state.mintCounter = tokenId;
    return { ok: true, value: true };
  }

  transfer(caller: string, amount: number, sender: string, recipient: string): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    if (recipient === "deployer") {
      return { ok: false, value: this.ERR_INVALID_RECIPIENT };
    }
    if (caller !== sender) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    const senderBalance = this.state.balances.get(sender) ?? 0;
    if (senderBalance < amount) {
      return { ok: false, value: this.ERR_INSUFFICIENT_BALANCE };
    }
    this.state.balances.set(sender, senderBalance - amount);
    const recipientBalance = this.state.balances.get(recipient) ?? 0;
    this.state.balances.set(recipient, recipientBalance + amount);
    return { ok: true, value: true };
  }

  burn(caller: string, amount: number): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    const senderBalance = this.state.balances.get(caller) ?? 0;
    if (senderBalance < amount) {
      return { ok: false, value: this.ERR_INSUFFICIENT_BALANCE };
    }
    this.state.balances.set(caller, senderBalance - amount);
    this.state.totalSupply -= amount;
    return { ok: true, value: true };
  }
}

// Test setup
const accounts = {
  deployer: "deployer",
  minter: "wallet_1",
  user1: "wallet_2",
  user2: "wallet_3",
};

describe("TokenManager Contract", () => {
  let contract: TokenManagerMock;

  beforeEach(() => {
    contract = new TokenManagerMock();
    vi.resetAllMocks();
  });

  it("should initialize with correct token metadata", () => {
    expect(contract.getName()).toEqual({ ok: true, value: "LanguageToken" });
    expect(contract.getSymbol()).toEqual({ ok: true, value: "LT" });
    expect(contract.getDecimals()).toEqual({ ok: true, value: 6 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 0 });
    expect(contract.getAdmin()).toEqual({ ok: true, value: "deployer" });
  });

  it("should allow admin to set new admin", () => {
    const result = contract.setAdmin(accounts.deployer, accounts.minter);
    expect(result).toEqual({ ok: true, value: true });
    expect(contract.getAdmin()).toEqual({ ok: true, value: accounts.minter });
  });

  it("should prevent non-admin from setting new admin", () => {
    const result = contract.setAdmin(accounts.user1, accounts.minter);
    expect(result).toEqual({ ok: false, value: 100 });
  });

  it("should allow admin to add minter", () => {
    const addMinter = contract.addMinter(accounts.deployer, accounts.minter);
    expect(addMinter).toEqual({ ok: true, value: true });
    expect(contract.isMinter(accounts.minter)).toEqual({ ok: true, value: true });
  });

  it("should prevent non-admin from adding minter", () => {
    const addMinter = contract.addMinter(accounts.user1, accounts.minter);
    expect(addMinter).toEqual({ ok: false, value: 100 });
  });

  it("should prevent adding already registered minter", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const addMinterAgain = contract.addMinter(accounts.deployer, accounts.minter);
    expect(addMinterAgain).toEqual({ ok: false, value: 105 });
  });

  it("should allow admin to remove minter", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const removeMinter = contract.removeMinter(accounts.deployer, accounts.minter);
    expect(removeMinter).toEqual({ ok: true, value: true });
    expect(contract.isMinter(accounts.minter)).toEqual({ ok: true, value: false });
  });

  it("should allow minter to mint tokens with valid metadata", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 1000000, accounts.user1, "Milestone: 10 lessons");
    expect(mintResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 1000000 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 1000000 });
    expect(contract.getMintCounter()).toEqual({ ok: true, value: 1 });

    const mintRecord = contract.getMintRecord(1);
    expect(mintRecord).toEqual({
      ok: true,
      value: expect.objectContaining({
        amount: 1000000,
        recipient: accounts.user1,
        metadata: "Milestone: 10 lessons",
      }),
    });
  });

  it("should prevent non-minter from minting", () => {
    const mintResult = contract.mint(accounts.user1, 1000000, accounts.user1, "Unauthorized mint");
    expect(mintResult).toEqual({ ok: false, value: 104 });
  });

  it("should prevent minting with invalid amount", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 0, accounts.user1, "Invalid amount");
    expect(mintResult).toEqual({ ok: false, value: 102 });
  });

  it("should prevent minting to contract owner", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 1000000, accounts.deployer, "Invalid recipient");
    expect(mintResult).toEqual({ ok: false, value: 103 });
  });

  it("should prevent minting with metadata too long", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const longMetadata = "a".repeat(501);
    const mintResult = contract.mint(accounts.minter, 1000000, accounts.user1, longMetadata);
    expect(mintResult).toEqual({ ok: false, value: 106 });
  });

  it("should prevent minting with empty metadata", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 1000000, accounts.user1, "");
    expect(mintResult).toEqual({ ok: false, value: 109 });
  });

  it("should prevent minting exceeding max supply", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 1000000001, accounts.user1, "Exceed supply");
    expect(mintResult).toEqual({ ok: false, value: 102 });
  });

  it("should allow token transfer between users", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000000, accounts.user1, "Test mint");
    const transferResult = contract.transfer(accounts.user1, 500000, accounts.user1, accounts.user2);
    expect(transferResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 500000 });
    expect(contract.getBalance(accounts.user2)).toEqual({ ok: true, value: 500000 });
  });

  it("should prevent transfer with insufficient balance", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100000, accounts.user1, "Test mint");
    const transferResult = contract.transfer(accounts.user1, 200000, accounts.user1, accounts.user2);
    expect(transferResult).toEqual({ ok: false, value: 107 });
  });

  it("should prevent unauthorized transfer", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000000, accounts.user1, "Test mint");
    const transferResult = contract.transfer(accounts.user2, 500000, accounts.user1, accounts.user2);
    expect(transferResult).toEqual({ ok: false, value: 100 });
  });

  it("should allow burning tokens", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000000, accounts.user1, "Test mint");
    const burnResult = contract.burn(accounts.user1, 300000);
    expect(burnResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 700000 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 700000 });
  });

  it("should prevent burning with insufficient balance", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100000, accounts.user1, "Test mint");
    const burnResult = contract.burn(accounts.user1, 200000);
    expect(burnResult).toEqual({ ok: false, value: 107 });
  });

  it("should pause and unpause contract", () => {
    const pauseResult = contract.pauseContract(accounts.deployer);
    expect(pauseResult).toEqual({ ok: true, value: true });
    expect(contract.isPaused()).toEqual({ ok: true, value: true });

    const mintDuringPause = contract.mint(accounts.deployer, 1000000, accounts.user1, "Paused mint");
    expect(mintDuringPause).toEqual({ ok: false, value: 101 });

    const transferDuringPause = contract.transfer(accounts.user1, 500000, accounts.user1, accounts.user2);
    expect(transferDuringPause).toEqual({ ok: false, value: 101 });

    const burnDuringPause = contract.burn(accounts.user1, 100000);
    expect(burnDuringPause).toEqual({ ok: false, value: 101 });

    const unpauseResult = contract.unpauseContract(accounts.deployer);
    expect(unpauseResult).toEqual({ ok: true, value: true });
    expect(contract.isPaused()).toEqual({ ok: true, value: false });
  });

  it("should prevent non-admin from pausing contract", () => {
    const pauseResult = contract.pauseContract(accounts.user1);
    expect(pauseResult).toEqual({ ok: false, value: 100 });
  });
});
