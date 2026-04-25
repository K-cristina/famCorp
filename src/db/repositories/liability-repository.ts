import type { Liability } from "@/types/entities";
import type { CreateLiabilityInput, UpdateLiabilityInput } from "@/types/inputs";
import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import { createId, nowIso } from "@/lib/id";

export interface LiabilityRepository {
  listByFamily(familyId: string): Promise<Liability[]>;
  create(input: CreateLiabilityInput): Promise<Liability>;
  update(id: string, patch: UpdateLiabilityInput): Promise<Liability>;
  remove(id: string): Promise<void>;
}

export class IndexedDbLiabilityRepository implements LiabilityRepository {
  async listByFamily(familyId: string): Promise<Liability[]> {
    return indexedDbAdapter.getAllByIndex<Liability>("liabilities", "familyId", familyId);
  }

  async create(input: CreateLiabilityInput): Promise<Liability> {
    const timestamp = nowIso();
    const liability: Liability = {
      id: createId(),
      familyId: input.familyId,
      name: input.name,
      liabilityType: input.liabilityType,
      ownerMemberId: input.ownerMemberId ?? null,
      principalBalance: input.principalBalance ?? 0,
      interestRate: input.interestRate ?? null,
      monthlyPayment: input.monthlyPayment ?? 0,
      maturityDate: input.maturityDate ?? null,
      securedByAssetId: input.securedByAssetId ?? null,
      purpose: input.purpose ?? null,
      riskLevel: input.riskLevel ?? "medium",
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("liabilities", liability);
  }

  async update(id: string, patch: UpdateLiabilityInput): Promise<Liability> {
    const current = await indexedDbAdapter.getById<Liability>("liabilities", id);
    if (!current) {
      throw new Error("Liability not found");
    }
    const next: Liability = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("liabilities", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("liabilities", id);
  }
}

export const liabilityRepository = new IndexedDbLiabilityRepository();
