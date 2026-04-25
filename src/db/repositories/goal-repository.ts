import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import type { Goal } from "@/types/entities";
import type { CreateGoalInput, UpdateGoalInput } from "@/types/inputs";
import { createId, nowIso } from "@/lib/id";

export interface GoalRepository {
  listByFamily(familyId: string): Promise<Goal[]>;
  getById(id: string): Promise<Goal | null>;
  create(input: CreateGoalInput): Promise<Goal>;
  update(id: string, patch: UpdateGoalInput): Promise<Goal>;
  remove(id: string): Promise<void>;
}

export class IndexedDbGoalRepository implements GoalRepository {
  async listByFamily(familyId: string): Promise<Goal[]> {
    return indexedDbAdapter.getAllByIndex<Goal>("goals", "familyId", familyId);
  }

  async getById(id: string): Promise<Goal | null> {
    return indexedDbAdapter.getById<Goal>("goals", id);
  }

  async create(input: CreateGoalInput): Promise<Goal> {
    const fundedAmount = 0;
    const targetAmount = Number(input.targetAmount || 0);
    const timestamp = nowIso();
    const goal: Goal = {
      id: createId(),
      familyId: input.familyId,
      name: input.name,
      goalType: input.goalType,
      targetAmount,
      targetDate: input.targetDate ?? null,
      priorityScore: input.priorityScore,
      rigidityType: input.rigidityType,
      targetMemberIds: input.targetMemberIds ?? [],
      ownerMemberId: input.ownerMemberId ?? null,
      currentFundedAmount: fundedAmount,
      fundingGap: targetAmount - fundedAmount,
      status: "active",
      description: input.description ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("goals", goal);
  }

  async update(id: string, patch: UpdateGoalInput): Promise<Goal> {
    const current = await this.getById(id);
    if (!current) {
      throw new Error("Goal not found");
    }
    const targetAmount = patch.targetAmount ?? current.targetAmount;
    const currentFundedAmount = patch.currentFundedAmount ?? current.currentFundedAmount;
    const next: Goal = {
      ...current,
      ...patch,
      targetMemberIds: patch.targetMemberIds ?? current.targetMemberIds,
      targetAmount,
      currentFundedAmount,
      fundingGap: patch.fundingGap ?? Math.max(targetAmount - currentFundedAmount, 0),
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("goals", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("goals", id);
  }
}

export const goalRepository = new IndexedDbGoalRepository();
