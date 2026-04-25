import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import type { Member } from "@/types/entities";
import type { CreateMemberInput, UpdateMemberInput } from "@/types/inputs";
import { createId, nowIso } from "@/lib/id";

export interface MemberRepository {
  listByFamily(familyId: string): Promise<Member[]>;
  getById(id: string): Promise<Member | null>;
  create(input: CreateMemberInput): Promise<Member>;
  update(id: string, patch: UpdateMemberInput): Promise<Member>;
  remove(id: string): Promise<void>;
}

export class IndexedDbMemberRepository implements MemberRepository {
  async listByFamily(familyId: string): Promise<Member[]> {
    return indexedDbAdapter.getAllByIndex<Member>("members", "familyId", familyId);
  }

  async getById(id: string): Promise<Member | null> {
    return indexedDbAdapter.getById<Member>("members", id);
  }

  async create(input: CreateMemberInput): Promise<Member> {
    const timestamp = nowIso();
    const member: Member = {
      id: createId(),
      familyId: input.familyId,
      name: input.name,
      roleInFamily: input.roleInFamily,
      birthDate: input.birthDate ?? null,
      gender: input.gender ?? null,
      maritalRole: input.maritalRole ?? null,
      isPrimaryContact: input.isPrimaryContact ?? false,
      employmentStatus: input.employmentStatus ?? null,
      annualIncome: input.annualIncome ?? 0,
      incomeStabilityScore: input.incomeStabilityScore ?? 50,
      riskPreference: input.riskPreference ?? "balanced",
      healthStatus: input.healthStatus ?? null,
      dependencyLevel: input.dependencyLevel ?? 0,
      careResponsibilityLevel: input.careResponsibilityLevel ?? 0,
      notes: input.notes ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("members", member);
  }

  async update(id: string, patch: UpdateMemberInput): Promise<Member> {
    const current = await this.getById(id);
    if (!current) {
      throw new Error("Member not found");
    }
    const next: Member = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("members", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("members", id);
  }
}

export const memberRepository = new IndexedDbMemberRepository();
