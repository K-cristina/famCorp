import { indexedDbAdapter, STORE_NAMES, type StoreName } from "@/db/adapter/indexeddb-adapter";
import type { AnalysisOutput, AnalysisRun, AnalysisOutputType } from "@/types/entities";
import type {
  CreateAnalysisOutputInput,
  CreateAnalysisRunInput,
} from "@/types/inputs";
import { createId, nowIso } from "@/lib/id";

export interface AnalysisRepository {
  createRun(input: CreateAnalysisRunInput): Promise<AnalysisRun>;
  completeRun(runId: string, outputs: CreateAnalysisOutputInput[]): Promise<void>;
  listOutputs(familyId: string, type?: AnalysisOutputType): Promise<AnalysisOutput[]>;
  getLatestOutput(
    familyId: string,
    type: AnalysisOutputType,
  ): Promise<AnalysisOutput | null>;
}

export class IndexedDbAnalysisRepository implements AnalysisRepository {
  async createRun(input: CreateAnalysisRunInput): Promise<AnalysisRun> {
    const timestamp = nowIso();
    const run: AnalysisRun = {
      id: createId(),
      familyId: input.familyId,
      analysisType: input.analysisType,
      inputSnapshotVersion: input.inputSnapshotVersion ?? 1,
      status: "running",
      triggerSource: input.triggerSource ?? "manual",
      startedAt: timestamp,
      completedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    return indexedDbAdapter.put(STORE_NAMES.analysisRuns, run);
  }

  async completeRun(runId: string, outputs: CreateAnalysisOutputInput[]): Promise<void> {
    // 更新 run 状态为 completed
    const run = await indexedDbAdapter.getById<AnalysisRun>(STORE_NAMES.analysisRuns, runId);
    if (!run) {
      throw new Error(`AnalysisRun not found: ${runId}`);
    }
    const updatedRun: AnalysisRun = {
      ...run,
      status: "completed",
      completedAt: nowIso(),
      updatedAt: nowIso(),
    };
    await indexedDbAdapter.put(STORE_NAMES.analysisRuns, updatedRun);

    // 写入 outputs
    await Promise.all(
      outputs.map((input) => this.createOutput({ ...input, analysisRunId: runId })),
    );
  }

  async listOutputs(familyId: string, type?: AnalysisOutputType): Promise<AnalysisOutput[]> {
    const all = await indexedDbAdapter.getAllByIndex<AnalysisOutput>(
      STORE_NAMES.analysisOutputs,
      "familyId",
      familyId,
    );
    if (type) {
      return all.filter((o) => o.outputType === type);
    }
    return all;
  }

  async getLatestOutput(
    familyId: string,
    type: AnalysisOutputType,
  ): Promise<AnalysisOutput | null> {
    const all = await this.listOutputs(familyId, type);
    // 按 createdAt 降序取最新
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all[0] ?? null;
  }

  private async createOutput(
    input: CreateAnalysisOutputInput & { analysisRunId: string },
  ): Promise<AnalysisOutput> {
    const output: AnalysisOutput = {
      id: createId(),
      analysisRunId: input.analysisRunId,
      familyId: input.familyId,
      outputType: input.outputType,
      summary: input.summary ?? null,
      score: input.score ?? null,
      resultJson: input.resultJson,
      version: input.version ?? 1,
      createdAt: nowIso(),
    };
    return indexedDbAdapter.put(STORE_NAMES.analysisOutputs, output);
  }
}

export const analysisRepository = new IndexedDbAnalysisRepository();
