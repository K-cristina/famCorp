import type { Asset } from "@/types/entities";
import type { CreateAssetInput, UpdateAssetInput } from "@/types/inputs";
import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import { createId, nowIso } from "@/lib/id";
import { accountRepository } from "./account-repository";

export interface AssetRepository {
  listByFamily(familyId: string): Promise<Asset[]>;
  getById(id: string): Promise<Asset | null>;
  create(input: CreateAssetInput): Promise<Asset>;
  update(id: string, patch: UpdateAssetInput): Promise<Asset>;
  remove(id: string): Promise<void>;
}

export class IndexedDbAssetRepository implements AssetRepository {
  async listByFamily(familyId: string): Promise<Asset[]> {
    return indexedDbAdapter.getAllByIndex<Asset>("assets", "familyId", familyId);
  }

  async getById(id: string): Promise<Asset | null> {
    return indexedDbAdapter.getById<Asset>("assets", id);
  }

  async create(input: CreateAssetInput): Promise<Asset> {
    // ✅ Phase 3: 验证 accountId 有效性（如果提供）
    if (input.accountId) {
      const account = await accountRepository.getById(input.accountId);
      if (!account) {
        throw new Error(`关联账户不存在: ${input.accountId}`);
      }
      if (account.familyId !== input.familyId) {
        throw new Error("资产关联的账户必须属于同一家族");
      }
    }

    const timestamp = nowIso();
    const asset: Asset = {
      id: createId(),
      familyId: input.familyId,
      accountId: input.accountId ?? null,
      name: input.name,
      assetType: input.assetType,
      assetBucket: input.assetBucket,
      ownerMemberId: input.ownerMemberId ?? null,
      currentValue: input.currentValue ?? 0,
      costBasis: input.costBasis ?? 0,
      currency: input.currency ?? "CNY",
      expectedReturnRate: input.expectedReturnRate ?? null,
      riskLevel: input.riskLevel ?? "medium",
      liquidityLevel: input.liquidityLevel ?? "medium",
      goalId: input.goalId ?? null,
      isPledged: input.isPledged ?? false,
      notes: input.notes ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("assets", asset);
  }

  async update(id: string, patch: UpdateAssetInput): Promise<Asset> {
    const current = await indexedDbAdapter.getById<Asset>("assets", id);
    if (!current) {
      throw new Error("Asset not found");
    }
    const next: Asset = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("assets", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("assets", id);
  }
}

export const assetRepository = new IndexedDbAssetRepository();
