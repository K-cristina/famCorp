import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import type { Family } from "@/types/entities";
import type { CreateFamilyInput, UpdateFamilyInput } from "@/types/inputs";
import { createId, nowIso } from "@/lib/id";

export interface FamilyRepository {
  getCurrentFamily(): Promise<Family | null>;
  createFamily(input: CreateFamilyInput): Promise<Family>;
  updateFamily(id: string, patch: UpdateFamilyInput): Promise<Family>;
}

export class IndexedDbFamilyRepository implements FamilyRepository {
  async getCurrentFamily(): Promise<Family | null> {
    const families = await indexedDbAdapter.getAll<Family>("families");
    return families[0] ?? null;
  }

  async createFamily(input: CreateFamilyInput): Promise<Family> {
    const timestamp = nowIso();
    const family: Family = {
      id: createId(),
      name: input.name,
      familyStage: input.familyStage,
      baseCurrency: input.baseCurrency,
      countryCode: input.countryCode ?? null,
      timezone: input.timezone,
      decisionMode: input.decisionMode,
      status: "active",
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("families", family);
  }

  async updateFamily(id: string, patch: UpdateFamilyInput): Promise<Family> {
    const current = await indexedDbAdapter.getById<Family>("families", id);
    if (!current) {
      throw new Error("Family not found");
    }
    const next: Family = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("families", next);
  }
}

export const familyRepository = new IndexedDbFamilyRepository();
