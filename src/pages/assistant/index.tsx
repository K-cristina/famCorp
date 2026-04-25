import { useEffect, useRef, useState } from "react";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { AssistantAnswer } from "@/types/view-models";

const QUICK_QUESTIONS = [
  "我们家现在最大的风险是什么？",
  "先还贷还是先投资？",
  "教育金准备够不够？",
  "家庭保险哪里最缺？",
  "养老金储备怎么样？",
  "我们家整体财务状况如何？",
];

export function AssistantPage() {
  const { ready, familyRepository, assistantService } = useAppServices();
  const [messages, setMessages] = useState<Array<{ id: string; role: string; text: string; answer?: AssistantAnswer }>>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // 加载历史对话
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    async function load() {
      const family = await familyRepository.getCurrentFamily();
      if (!family || cancelled) return;
      setFamilyId(family.id);

      const conversation = await assistantService.getConversation(family.id);
      if (cancelled) return;
      setMessages(conversation.messages.map((m) => ({ ...m, answer: undefined })));
    }

    load();
    return () => { cancelled = true; };
  }, [ready, familyRepository, assistantService]);

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  async function handleSend(question: string) {
    if (!familyId || loading) return;

    const userMsg = { id: `temp-user-${Date.now()}`, role: "user" as const, text: question };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const answer = await assistantService.askQuestion(familyId, question);
      const assistantMsg = {
        id: `temp-assistant-${Date.now()}`,
        role: "assistant" as const,
        text: answer.conclusion,
        answer,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error("[Assistant] askQuestion failed:", errMsg);
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: "assistant" as const, text: `回答生成失败：${errMsg}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = input.trim();
      if (trimmed) handleSend(trimmed);
    }
  }

  if (!ready) {
    return (
      <PageShell title="家庭 CFO" subtitle="正在初始化...">
        <InfoCard title="加载中"><p>请稍候...</p></InfoCard>
      </PageShell>
    );
  }

  if (!familyId) {
    return (
      <PageShell title="家庭 CFO" subtitle="问一个问题，获取结构化建议。">
        <InfoCard title="开始建档">
          <p>先完成家庭建档，助手才能基于你的家庭数据提供建议。</p>
        </InfoCard>
      </PageShell>
    );
  }

  return (
    <PageShell title="家庭 CFO" subtitle="基于你的家庭数据，给出结构化建议。">
      {/* 消息列表 */}
      <div className="chat-messages" ref={listRef}>
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>你好！我是你的家庭 CFO 助手。</p>
            <p>你可以问我关于家庭财务的任何问题，我会基于你的家庭数据给出建议。</p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble chat-bubble--${msg.role}`}>
            {msg.role === "user" ? (
              <div className="chat-bubble__content">
                <p>{msg.text}</p>
              </div>
            ) : (
              <div className="chat-bubble__content">
                <p className="chat-bubble__conclusion">{msg.text}</p>
                {msg.answer && (
                  <div className="chat-bubble__details">
                    {msg.answer.reasons.length > 0 && (
                      <div className="chat-detail-section">
                        <strong>分析</strong>
                        <ul className="plain-list">
                          {msg.answer.reasons.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      </div>
                    )}
                    {msg.answer.evidence.length > 0 && (
                      <div className="chat-detail-section">
                        <strong>数据依据</strong>
                        <ul className="plain-list">
                          {msg.answer.evidence.map((e, i) => <li key={i}>{e}</li>)}
                        </ul>
                      </div>
                    )}
                    {msg.answer.suggestedActions.length > 0 && (
                      <div className="chat-detail-section">
                        <strong>建议动作</strong>
                        <ul className="plain-list">
                          {msg.answer.suggestedActions.map((a, i) => <li key={i}>{a}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="chat-bubble chat-bubble--assistant">
            <div className="chat-bubble__content">
              <p className="chat-typing">正在分析你的家庭数据...</p>
            </div>
          </div>
        )}
      </div>

      {/* 快捷问题 */}
      {messages.length === 0 && (
        <div className="chat-quick">
          <InfoCard title="快捷问题">
            <div className="stack-list">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  className="quick-question-btn"
                  type="button"
                  onClick={() => handleSend(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </InfoCard>
        </div>
      )}

      {/* 输入框 */}
      <div className="chat-input-bar">
        <input
          className="chat-input"
          type="text"
          placeholder="输入你的财务问题..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          className="primary-button"
          type="button"
          disabled={!input.trim() || loading}
          onClick={() => {
            const trimmed = input.trim();
            if (trimmed) handleSend(trimmed);
          }}
        >
          发送
        </button>
      </div>
    </PageShell>
  );
}
