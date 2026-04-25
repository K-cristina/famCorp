import type { Account } from "@/types/entities";
import type { CreateAccountInput, UpdateAccountInput } from "@/types/inputs";
import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import { createId, nowIso } from "@/lib/id";

export interface AccountRepository {
  listByFamily(familyId: string): Promise<Account[]>;
  create(input: CreateAccountInput): Promise<Account>;
  update(id: string, patch: UpdateAccountInput): Promise<Account>;
  remove(id: string): Promise<void>;
}

export class IndexedDbAccountRepository implements AccountRepository {
  async listByFamily(familyId: string): Promise<Account[]> {
    return indexedDbAdapter.getAllByIndex<Account>("accounts", "familyId", familyId);
  }

  async create(input: CreateAccountInput): Promise<Account> {
    const timestamp = nowIso();
    const account: Account = {
      id: createId(),
      familyId: input.familyId,
      name: input.name,
      accountType: input.accountType,
      institutionName: input.institutionName ?? null,
      currency: input.currency ?? "CNY",
      ownerMemberId: input.ownerMemberId ?? null,
      currentBalance: input.currentBalance ?? 0,
      liquidityLevel: input.liquidityLevel ?? "high",
      isJointAccount: input.isJointAccount ?? false,
      status: "active",
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("accounts", account);
  }

  async update(id: string, patch: UpdateAccountInput): Promise<Account> {
    const current = await indexedDbAdapter.getById<Account>("accounts", id);
    if (!current) {
      throw new Error("Account not found");
    }
    const next: Account = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("accounts", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("accounts", id);
  }
}

export const accountRepository = new IndexedDbAccountRepository();
