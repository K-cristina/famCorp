import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { BootstrapFamilyPayload, CreateGoalInput, CreateMemberInput } from "@/types/inputs";
import { createId } from "@/lib/id";

type DraftMember = Omit<CreateMemberInput, "familyId" | "annualIncome"> & {
  draftId: string;
  annualIncomeInput: string;
};
type DraftGoal = Omit<CreateGoalInput, "familyId" | "targetAmount"> & {
  targetAmountInput: string;
};

function createInitialMember(): DraftMember {
  return {
    draftId: createId(),
    name: "",
    roleInFamily: "self",
    birthDate: null,
    gender: null,
    maritalRole: null,
    isPrimaryContact: false,
    employmentStatus: "employed",
    annualIncomeInput: "",
    incomeStabilityScore: 50,
    riskPreference: "balanced",
    healthStatus: null,
    dependencyLevel: 0,
    careResponsibilityLevel: 0,
    notes: null,
  };
}

const initialGoal: DraftGoal = {
  name: "",
  goalType: "emergency",
  targetAmountInput: "",
  targetDate: null,
  priorityScore: 80,
  rigidityType: "important",
  targetMemberIds: [],
  ownerMemberId: null,
  description: null,
};

export function OnboardingPage() {
  const navigate = useNavigate();
  const { ready, onboardingService } = useAppServices();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [familyName, setFamilyName] = useState("我的家庭");
  const [familyStage, setFamilyStage] = useState<BootstrapFamilyPayload["family"]["familyStage"]>(
    "wealth_accumulation",
  );
  const [decisionMode, setDecisionMode] =
    useState<BootstrapFamilyPayload["family"]["decisionMode"]>("joint");
  const [members, setMembers] = useState<DraftMember[]>([
    { ...createInitialMember(), name: "我", isPrimaryContact: true },
  ]);
  const [goals, setGoals] = useState<DraftGoal[]>([{ ...initialGoal, name: "家庭应急金" }]);

  const memberOptions = useMemo(
    () => members.map((member) => member.name.trim()).filter(Boolean),
    [members],
  );

  async function handleSubmit() {
    if (!ready || submitting) {
      return;
    }

    const cleanedMembers = members.filter((member) => member.name.trim());
    const cleanedGoals = goals.filter(
      (goal) => goal.name.trim() && Number(goal.targetAmountInput || 0) > 0,
    );

    if (!familyName.trim()) {
      setError("请先填写家庭名称。");
      setStep(0);
      return;
    }
    if (!cleanedMembers.length) {
      setError("至少需要添加一位家庭成员。");
      setStep(1);
      return;
    }
    if (!cleanedGoals.length) {
      setError("至少需要添加一个家庭目标。");
      setStep(2);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onboardingService.bootstrapFamily({
        family: {
          name: familyName.trim(),
          familyStage,
          baseCurrency: "CNY",
          countryCode: "CN",
          timezone: "Asia/Shanghai",
          decisionMode,
        },
        members: cleanedMembers.map((member, index) => ({
          name: member.name.trim(),
          roleInFamily: member.roleInFamily,
          birthDate: member.birthDate ?? null,
          gender: member.gender ?? null,
          maritalRole: member.maritalRole ?? null,
          isPrimaryContact: index === 0 || member.isPrimaryContact,
          employmentStatus: member.employmentStatus ?? null,
          annualIncome: Number(member.annualIncomeInput || 0),
          incomeStabilityScore: member.incomeStabilityScore ?? 50,
          riskPreference: member.riskPreference,
          healthStatus: member.healthStatus ?? null,
          dependencyLevel: member.dependencyLevel ?? 0,
          careResponsibilityLevel: member.careResponsibilityLevel ?? 0,
          notes: member.notes ?? null,
        })),
        goals: cleanedGoals.map((goal) => ({
          ...goal,
          name: goal.name.trim(),
          targetAmount: Number(goal.targetAmountInput || 0),
        })),
      });
      navigate("/home", { replace: true });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "初始化失败，请重试。");
    } finally {
      setSubmitting(false);
    }
  }

  function updateMember(index: number, patch: Partial<DraftMember>) {
    setMembers((current) =>
      current.map((member, currentIndex) =>
        currentIndex === index ? { ...member, ...patch } : member,
      ),
    );
  }

  function updateGoal(index: number, patch: Partial<DraftGoal>) {
    setGoals((current) =>
      current.map((goal, currentIndex) =>
        currentIndex === index ? { ...goal, ...patch } : goal,
      ),
    );
  }

  function toggleGoalBeneficiary(index: number, memberName: string) {
    const currentIds = goals[index]?.targetMemberIds ?? [];
    const nextIds = currentIds.includes(memberName)
      ? currentIds.filter((value) => value !== memberName)
      : [...currentIds, memberName];
    updateGoal(index, { targetMemberIds: nextIds });
  }

  return (
    <PageShell
      title="初始化向导"
      subtitle="先把家庭、成员和目标建起来，后面我们再接资产、现金流和报告。"
    >
      <InfoCard title="当前进度" hint={`步骤 ${step + 1} / 3`}>
        <div className="stepper">
          {["家庭", "成员", "目标"].map((label, index) => (
            <button
              key={label}
              className={index === step ? "step-pill active" : "step-pill"}
              type="button"
              onClick={() => setStep(index)}
            >
              {label}
            </button>
          ))}
        </div>
      </InfoCard>

      {error ? (
        <InfoCard title="提示">
          <p className="error-text">{error}</p>
        </InfoCard>
      ) : null}

      {step === 0 ? (
        <InfoCard title="家庭基础信息">
          <div className="form-grid">
            <label className="field">
              <span>家庭名称</span>
              <input value={familyName} onChange={(event) => setFamilyName(event.target.value)} />
            </label>

            <label className="field">
              <span>家庭阶段</span>
              <select
                value={familyStage}
                onChange={(event) =>
                  setFamilyStage(event.target.value as typeof familyStage)
                }
              >
                <option value="newlywed">新婚建家</option>
                <option value="childraising">育儿阶段</option>
                <option value="education">教育阶段</option>
                <option value="wealth_accumulation">资产积累</option>
                <option value="retirement">养老阶段</option>
                <option value="legacy">传承阶段</option>
              </select>
            </label>

            <label className="field">
              <span>决策方式</span>
              <select
                value={decisionMode}
                onChange={(event) =>
                  setDecisionMode(event.target.value as typeof decisionMode)
                }
              >
                <option value="joint">共同决策</option>
                <option value="primary_decider">主决策人</option>
                <option value="consultative">协商制</option>
              </select>
            </label>
          </div>
        </InfoCard>
      ) : null}

      {step === 1 ? (
        <InfoCard title="家庭成员">
          <div className="stack-list">
            {members.map((member, index) => (
              <div key={member.draftId} className="editor-card">
                <div className="editor-card__title">
                  <strong>成员 {index + 1}</strong>
                  {members.length > 1 ? (
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() =>
                        setMembers((current) => current.filter((_, currentIndex) => currentIndex !== index))
                      }
                    >
                      删除
                    </button>
                  ) : null}
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>姓名</span>
                    <input
                      value={member.name}
                      onChange={(event) => updateMember(index, { name: event.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>家庭角色</span>
                    <select
                      value={member.roleInFamily}
                      onChange={(event) =>
                        updateMember(index, {
                          roleInFamily: event.target.value as DraftMember["roleInFamily"],
                        })
                      }
                    >
                      <option value="self">本人</option>
                      <option value="spouse">配偶</option>
                      <option value="child">子女</option>
                      <option value="parent">父母</option>
                      <option value="other">其他</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>就业状态</span>
                    <select
                      value={member.employmentStatus ?? "employed"}
                      onChange={(event) =>
                        updateMember(index, {
                          employmentStatus:
                            event.target.value as NonNullable<DraftMember["employmentStatus"]>,
                        })
                      }
                    >
                      <option value="employed">在职</option>
                      <option value="self_employed">自由职业</option>
                      <option value="retired">退休</option>
                      <option value="student">学生</option>
                      <option value="unemployed">暂无工作</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>年收入</span>
                    <input
                      inputMode="decimal"
                      placeholder="例如 200000"
                      min="0"
                      value={member.annualIncomeInput}
                      onChange={(event) =>
                        updateMember(index, { annualIncomeInput: event.target.value })
                      }
                    />
                  </label>

                  <label className="field">
                    <span>风险偏好</span>
                    <select
                      value={member.riskPreference}
                      onChange={(event) =>
                        updateMember(index, {
                          riskPreference: event.target.value as DraftMember["riskPreference"],
                        })
                      }
                    >
                      <option value="conservative">保守</option>
                      <option value="balanced">平衡</option>
                      <option value="growth">成长</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            className="primary-button secondary"
            type="button"
            onClick={() => setMembers((current) => [...current, createInitialMember()])}
          >
            添加成员
          </button>
        </InfoCard>
      ) : null}

      {step === 2 ? (
        <InfoCard title="家庭目标">
          <div className="stack-list">
            {goals.map((goal, index) => (
              <div key={`${goal.name}-${index}`} className="editor-card">
                <div className="editor-card__title">
                  <strong>目标 {index + 1}</strong>
                  {goals.length > 1 ? (
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() =>
                        setGoals((current) => current.filter((_, currentIndex) => currentIndex !== index))
                      }
                    >
                      删除
                    </button>
                  ) : null}
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>目标名称</span>
                    <input
                      value={goal.name}
                      onChange={(event) => updateGoal(index, { name: event.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>目标类型</span>
                    <select
                      value={goal.goalType}
                      onChange={(event) =>
                        updateGoal(index, { goalType: event.target.value as DraftGoal["goalType"] })
                      }
                    >
                      <option value="emergency">应急金</option>
                      <option value="education">教育金</option>
                      <option value="retirement">养老</option>
                      <option value="housing">住房</option>
                      <option value="care">照护</option>
                      <option value="travel">旅行</option>
                      <option value="business">创业</option>
                      <option value="other">其他</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>目标金额</span>
                    <input
                      inputMode="decimal"
                      placeholder="例如 300000"
                      value={goal.targetAmountInput}
                      onChange={(event) =>
                        updateGoal(index, { targetAmountInput: event.target.value })
                      }
                    />
                  </label>

                  <label className="field">
                    <span>优先级</span>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={goal.priorityScore}
                      onChange={(event) =>
                        updateGoal(index, { priorityScore: Number(event.target.value || 1) })
                      }
                    />
                  </label>

                  <div className="field field-full">
                    <span>受益成员</span>
                    <div className="checkbox-list">
                      {memberOptions.length ? (
                        memberOptions.map((memberName) => (
                          <label key={memberName} className="checkbox-item">
                            <input
                              type="checkbox"
                              checked={(goal.targetMemberIds ?? []).includes(memberName)}
                              onChange={() => toggleGoalBeneficiary(index, memberName)}
                            />
                            <span>{memberName}</span>
                          </label>
                        ))
                      ) : (
                        <p className="field-hint">请先在上一步添加家庭成员。</p>
                      )}
                    </div>
                  </div>

                  <label className="field">
                    <span>负责人</span>
                    <select
                      value={goal.ownerMemberId ?? ""}
                      onChange={(event) =>
                        updateGoal(index, { ownerMemberId: event.target.value || null })
                      }
                    >
                      <option value="">暂不指定</option>
                      {memberOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            className="primary-button secondary"
            type="button"
            onClick={() => setGoals((current) => [...current, { ...initialGoal }])}
          >
            添加目标
          </button>
        </InfoCard>
      ) : null}

      <div className="action-row">
        {step > 0 ? (
          <button className="ghost-button" type="button" onClick={() => setStep((current) => current - 1)}>
            上一步
          </button>
        ) : null}

        {step < 2 ? (
          <button className="primary-button" type="button" onClick={() => setStep((current) => current + 1)}>
            下一步
          </button>
        ) : (
          <button className="primary-button" type="button" onClick={handleSubmit} disabled={!ready || submitting}>
            {submitting ? "正在建档..." : "完成建档"}
          </button>
        )}
      </div>
    </PageShell>
  );
}
