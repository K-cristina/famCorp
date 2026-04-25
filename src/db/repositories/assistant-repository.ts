import { indexedDbAdapter, STORE_NAMES } from "@/db/adapter/indexeddb-adapter";
import type { AssistantMessage, AssistantSession, SessionType } from "@/types/entities";
import type {
  CreateAssistantMessageInput,
  CreateAssistantSessionInput,
} from "@/types/inputs";
import { createId, nowIso } from "@/lib/id";

export interface AssistantRepository {
  createSession(input: CreateAssistantSessionInput): Promise<AssistantSession>;
  listMessages(sessionId: string): Promise<AssistantMessage[]>;
  appendMessage(input: CreateAssistantMessageInput): Promise<AssistantMessage>;
  getLatestSession(familyId: string): Promise<AssistantSession | null>;
  endSession(sessionId: string): Promise<void>;
}

export class IndexedDbAssistantRepository implements AssistantRepository {
  async createSession(input: CreateAssistantSessionInput): Promise<AssistantSession> {
    const timestamp = nowIso();
    const session: AssistantSession = {
      id: createId(),
      familyId: input.familyId,
      sessionType: (input.sessionType ?? "family_cfo") as SessionType,
      startedAt: timestamp,
      endedAt: null,
      createdAt: timestamp,
    };
    return indexedDbAdapter.put(STORE_NAMES.assistantSessions, session);
  }

  async listMessages(sessionId: string): Promise<AssistantMessage[]> {
    const all = await indexedDbAdapter.getAllByIndex<AssistantMessage>(
      STORE_NAMES.assistantMessages,
      "sessionId",
      sessionId,
    );
    return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async appendMessage(input: CreateAssistantMessageInput): Promise<AssistantMessage> {
    const message: AssistantMessage = {
      id: createId(),
      sessionId: input.sessionId,
      familyId: input.familyId,
      role: input.role,
      messageText: input.messageText,
      structuredPayloadJson: input.structuredPayloadJson ?? "",
      createdAt: nowIso(),
    };
    return indexedDbAdapter.put(STORE_NAMES.assistantMessages, message);
  }

  async getLatestSession(familyId: string): Promise<AssistantSession | null> {
    const all = await indexedDbAdapter.getAllByIndex<AssistantSession>(
      STORE_NAMES.assistantSessions,
      "familyId",
      familyId,
    );
    // 取最近一条未结束的会话，否则取最新的一条
    const active = all.filter((s) => s.endedAt === null);
    const sorted = (active.length > 0 ? active : all).sort(
      (a, b) => b.startedAt.localeCompare(a.startedAt),
    );
    return sorted[0] ?? null;
  }

  async endSession(sessionId: string): Promise<void> {
    const session = await indexedDbAdapter.getById<AssistantSession>(
      STORE_NAMES.assistantSessions,
      sessionId,
    );
    if (!session) return;
    await indexedDbAdapter.put(STORE_NAMES.assistantSessions, {
      ...session,
      endedAt: nowIso(),
    });
  }
}

export const assistantRepository = new IndexedDbAssistantRepository();
