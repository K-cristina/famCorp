import { useEffect, useMemo, useState } from "react";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { Goal, Member } from "@/types/entities";
import type { GoalProgressViewModel } from "@/types/view-models";

export function GoalsPage() {
  const { ready, familyRepository, goalRepository, memberRepository, goalPlanningService } = useAppServices();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [goalProgress, setGoalProgress] = useState<GoalProgressViewModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [goalType, setGoalType] = useState<Goal["goalType"]>("emergency");
  const [targetAmountInput, setTargetAmountInput] = useState("");
  const [priorityScore, setPriorityScore] = useState(80);
  const [ownerMemberId, setOwnerMemberId] = useState("");
  const [targetMemberIds, setTargetMemberIds] = useState<string[]>([]);

  async function loadData() {
    if (!ready) {
      return;
    }

    setLoading(true);
    const family = await familyRepository.getCurrentFamily();
    if (!family) {
      setFamilyId(null);
      setGoals([]);
      setMembers([]);
      setGoalProgress([]);
      setLoading(false);
      return;
    }

    const [nextGoals, nextMembers, progress] = await Promise.all([
      goalRepository.listByFamily(family.id),
      memberRepository.listByFamily(family.id),
      goalPlanningService.getGoalProgress(family.id),
    ]);

    setFamilyId(family.id);
    setGoals(nextGoals.sort((a, b) => b.priorityScore - a.priorityScore));
    setMembers(nextMembers);
    setGoalProgress(progress);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, [ready]);

  const memberNameById = useMemo(
    () => new Map(members.map((member) => [member.id, member.name])),
    [members],
  );

  // 获取目标进度的辅助函数
  const getProgressByGoalId = useMemo(() => {
    const map = new Map(goalProgress.map((p) => [p.goalId, p]));
    return (goalId: string) => map.get(goalId);
  }, [goalProgress]);

  function toggleBeneficiary(memberId: string) {
    setTargetMemberIds((current) =>
      current.includes(memberId)
        ? current.filter((value) => value !== memberId)
        : [...current, memberId],
    );
  }

  async function handleCreateGoal() {
    if (!familyId || saving) {
      return;
    }
    const targetAmount = Number(targetAmountInput || 0);
    if (!name.trim() || targetAmount <= 0) {
      setError("请至少填写目标名称，并输入大于 0 的目标金额。");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await goalRepository.create({
        familyId,
        name: name.trim(),
        goalType,
        targetAmount,
        priorityScore,
        rigidityType: priorityScore >= 90 ? "mandatory" : "important",
        ownerMemberId: ownerMemberId || null,
        targetMemberIds,
        targetDate: null,
        description: null,
      });
      setName("");
      setGoalType("emergency");
      setTargetAmountInput("");
      setPriorityScore(80);
      setOwnerMemberId("");
      setTargetMemberIds([]);
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "新增目标失败。");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteGoal(goalId: string) {
    await goalRepository.remove(goalId);
    await loadData();
  }

  return (
    <PageShell
      title="家庭目标"
      subtitle="把教育、养老、应急和照护目标结构化下来。"
    >
      {!familyId && !loading ? (
        <InfoCard title="还没有家庭数据">
          <p>先去初始化向导完成建档，再回来管理家庭目标。</p>
        </InfoCard>
      ) : null}

      {error ? (
        <InfoCard title="提示">
          <p className="error-text">{error}</p>
        </InfoCard>
      ) : null}

      <InfoCard title="新增目标" hint="本地存储">
        <div className="form-grid">
          <label className="field">
            <span>目标名称</span>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>

          <label className="field">
            <span>目标类型</span>
            <select
              value={goalType}
              onChange={(event) => setGoalType(event.target.value as Goal["goalType"])}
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
              placeholder="例如 200000"
              value={targetAmountInput}
              onChange={(event) => setTargetAmountInput(event.target.value)}
            />
          </label>

          <label className="field">
            <span>优先级</span>
            <input
              type="number"
              min="1"
              max="100"
              value={priorityScore}
              onChange={(event) => setPriorityScore(Number(event.target.value || 1))}
            />
          </label>

          <label className="field">
            <span>负责人</span>
            <select
              value={ownerMemberId}
              onChange={(event) => setOwnerMemberId(event.target.value)}
            >
              <option value="">暂不指定</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>

          <div className="field field-full">
            <span>受益成员</span>
            <div className="checkbox-list">
              {members.length ? (
                members.map((member) => (
                  <label key={member.id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={targetMemberIds.includes(member.id)}
                      onChange={() => toggleBeneficiary(member.id)}
                    />
                    <span>{member.name}</span>
                  </label>
                ))
              ) : (
                <p className="field-hint">请先在“我的”页添加家庭成员。</p>
              )}
            </div>
          </div>
        </div>

        <div className="action-row">
          <button
            className="primary-button"
            type="button"
            onClick={handleCreateGoal}
            disabled={!familyId || saving}
          >
            {saving ? "正在保存..." : "新增目标"}
          </button>
        </div>
      </InfoCard>

      <InfoCard title="目标列表" hint={loading ? "加载中" : `${goals.length} 项`}>
        {loading ? (
          <p>正在读取本地目标...</p>
        ) : goals.length ? (
          <div className="stack-list">
            {goals.map((goal) => {
              const progress = getProgressByGoalId(goal.id);
              const progressPercent = progress && goal.targetAmount > 0
                ? Math.min(100, Math.round((progress.fundedAmount / goal.targetAmount) * 100))
                : 0;

              return (
                <div key={goal.id} className="editor-card">
                  <div className="editor-card__title">
                    <strong>{goal.name}</strong>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => handleDeleteGoal(goal.id)}
                    >
                      删除
                    </button>
                  </div>
                  <div className="detail-list">
                    <p>类型：{goal.goalType}</p>
                    <p>目标金额：¥{goal.targetAmount.toLocaleString("zh-CN")}</p>
                    
                    {/* 进度条 */}
                    {progress && (
                      <div style={{ margin: '8px 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '12px', color: '#666' }}>
                            已筹：¥{progress.fundedAmount.toLocaleString("zh-CN")}
                          </span>
                          <span style={{ fontSize: '12px', color: '#666' }}>
                            缺口：¥{progress.fundingGap.toLocaleString("zh-CN")}
                          </span>
                        </div>
                        <div style={{
                          width: '100%',
                          height: '8px',
                          backgroundColor: '#e0e0e0',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            width: `${progressPercent}%`,
                            height: '100%',
                            backgroundColor: progressPercent >= 100 ? '#52c41a' : progressPercent >= 50 ? '#1890ff' : '#faad14',
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                        <p style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                          完成度：{progressPercent}%
                        </p>
                      </div>
                    )}
                    
                    <p>优先级：{goal.priorityScore}</p>
                    <p>负责人：{goal.ownerMemberId ? memberNameById.get(goal.ownerMemberId) ?? "未知" : "暂未指定"}</p>
                    <p>
                      受益成员：
                      {goal.targetMemberIds.length
                        ? goal.targetMemberIds
                            .map((memberId) => memberNameById.get(memberId) ?? "未知")
                            .join("、")
                        : "暂未指定"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p>还没有目标，先新增一个最重要的家庭目标。</p>
        )}
      </InfoCard>
    </PageShell>
  );
}
