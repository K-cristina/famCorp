import type { Cashflow } from "@/types/entities";
import type {
  CashflowQuery,
  CreateCashflowInput,
  UpdateCashflowInput,
} from "@/types/inputs";
import type { MonthlyCashflowSummary } from "@/types/view-models";
import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import { createId, nowIso } from "@/lib/id";

export interface CashflowRepository {
  listByFamily(familyId: string, query?: CashflowQuery): Promise<Cashflow[]>;
  create(input: CreateCashflowInput): Promise<Cashflow>;
  update(id: string, patch: UpdateCashflowInput): Promise<Cashflow>;
  remove(id: string): Promise<void>;
  getMonthlySummary(familyId: string, month: string): Promise<MonthlyCashflowSummary>;
}

function matchesMonth(dateIso: string, month: string): boolean {
  return dateIso.startsWith(month);
}

export class IndexedDbCashflowRepository implements CashflowRepository {
  async listByFamily(familyId: string, query?: CashflowQuery): Promise<Cashflow[]> {
    const records = await indexedDbAdapter.getAllByIndex<Cashflow>(
      "cashflows",
      "familyId",
      familyId,
    );

    return records
      .filter((record) => {
        if (query?.flowType && record.flowType !== query.flowType) {
          return false;
        }
        if (query?.month && !matchesMonth(record.occurredAt, query.month)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }

  async create(input: CreateCashflowInput): Promise<Cashflow> {
    const timestamp = nowIso();
    const cashflow: Cashflow = {
      id: createId(),
      familyId: input.familyId,
      accountId: input.accountId ?? null,
      memberId: input.memberId ?? null,
      flowType: input.flowType,
      categoryLevel1: input.categoryLevel1,
      categoryLevel2: input.categoryLevel2 ?? null,
      amount: input.amount,
      currency: input.currency ?? "CNY",
      occurredAt: input.occurredAt,
      isRecurring: input.isRecurring ?? false,
      counterparty: input.counterparty ?? null,
      notes: input.notes ?? null,
      source: input.source ?? "manual",
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    return indexedDbAdapter.put("cashflows", cashflow);
  }

  async update(id: string, patch: UpdateCashflowInput): Promise<Cashflow> {
    const current = await indexedDbAdapter.getById<Cashflow>("cashflows", id);
    if (!current) {
      throw new Error("Cashflow not found");
    }
    const next: Cashflow = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    };
    return indexedDbAdapter.put("cashflows", next);
  }

  async remove(id: string): Promise<void> {
    await indexedDbAdapter.delete("cashflows", id);
  }

  async getMonthlySummary(familyId: string, month: string): Promise<MonthlyCashflowSummary> {
    const records = await this.listByFamily(familyId, { month });
    const income = records
      .filter((record) => record.flowType === "income")
      .reduce((sum, record) => sum + record.amount, 0);
    const expense = records
      .filter((record) => record.flowType === "expense")
      .reduce((sum, record) => sum + record.amount, 0);
    const transfer = records
      .filter((record) => record.flowType === "transfer")
      .reduce((sum, record) => sum + record.amount, 0);

    return {
      month,
      income,
      expense,
      transfer,
      surplus: income - expense,
    };
  }
}

export const cashflowRepository = new IndexedDbCashflowRepository();
