import type { AIClient } from "@/ai/api/client";
import type {
  AssistantQuestionRequest,
  AssistantQuestionResponse,
} from "@/types/api";

export class AssistantApi {
  constructor(private readonly client: AIClient) {}

  ask(payload: AssistantQuestionRequest) {
    return this.client.post<AssistantQuestionRequest, AssistantQuestionResponse>(
      "/assistant/ask",
      payload,
    );
  }
}
