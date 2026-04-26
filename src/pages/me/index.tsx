import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppServices } from "@/app/providers";
import { useAppMode } from "@/app/mode-context";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { Member } from "@/types/entities";

export function MePage() {
  const navigate = useNavigate();
  const { ready, db, familyRepository, memberRepository } = useAppServices();
  const { mode, isTestMode, switchToUserMode, switchToTestMode } = useAppMode();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [roleInFamily, setRoleInFamily] = useState<Member["roleInFamily"]>("spouse");
  const [annualIncomeInput, setAnnualIncomeInput] = useState("");
  const [riskPreference, setRiskPreference] = useState<Member["riskPreference"]>("balanced");

  async function loadData() {
    if (!ready) {
      return;
    }

    setLoading(true);
    const family = await familyRepository.getCurrentFamily();
    if (!family) {
      setFamilyId(null);
      setMembers([]);
      setLoading(false);
      return;
    }

    const nextMembers = await memberRepository.listByFamily(family.id);
    setFamilyId(family.id);
    setMembers(nextMembers);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, [ready]);

  async function handleAddMember() {
    if (!familyId || saving || !name.trim()) {
      return;
    }

    setSaving(true);
    try {
      await memberRepository.create({
        familyId,
        name: name.trim(),
        roleInFamily,
        employmentStatus: Number(annualIncomeInput || 0) > 0 ? "employed" : null,
        annualIncome: Number(annualIncomeInput || 0),
        riskPreference,
      });
      setName("");
      setRoleInFamily("spouse");
      setAnnualIncomeInput("");
      setRiskPreference("balanced");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMember(memberId: string) {
    await memberRepository.remove(memberId);
    await loadData();
  }

  async function handleClearLocalData() {
    await db.clearAll();
    navigate("/", { replace: true });
  }

  return (
    <PageShell
      title="我的"
      subtitle="管理本地数据状态、导出和清空测试数据。"
    >
      <InfoCard title="家庭成员" hint={loading ? "加载中" : `${members.length} 人`}>
        {!familyId && !loading ? (
          <p>先完成初始化建档，再回来维护家庭成员。</p>
        ) : (
          <>
            <div className="form-grid">
              <label className="field">
                <span>姓名</span>
                <input value={name} onChange={(event) => setName(event.target.value)} />
              </label>

              <label className="field">
                <span>家庭角色</span>
                <select
                  value={roleInFamily}
                  onChange={(event) =>
                    setRoleInFamily(event.target.value as Member["roleInFamily"])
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
                <span>年收入</span>
                <input
                  inputMode="decimal"
                  placeholder="例如 120000"
                  value={annualIncomeInput}
                  onChange={(event) => setAnnualIncomeInput(event.target.value)}
                />
              </label>

              <label className="field">
                <span>风险偏好</span>
                <select
                  value={riskPreference}
                  onChange={(event) =>
                    setRiskPreference(event.target.value as Member["riskPreference"])
                  }
                >
                  <option value="conservative">保守</option>
                  <option value="balanced">平衡</option>
                  <option value="growth">成长</option>
                </select>
              </label>
            </div>

            <div className="action-row">
              <button
                className="primary-button"
                type="button"
                onClick={handleAddMember}
                disabled={!familyId || saving}
              >
                {saving ? "正在保存..." : "新增成员"}
              </button>
            </div>

            <div className="stack-list">
              {members.map((member) => (
                <div key={member.id} className="editor-card">
                  <div className="editor-card__title">
                    <strong>{member.name}</strong>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => handleDeleteMember(member.id)}
                    >
                      删除
                    </button>
                  </div>
                  <div className="detail-list">
                    <p>角色：{member.roleInFamily}</p>
                    <p>年收入：¥{member.annualIncome.toLocaleString("zh-CN")}</p>
                    <p>风险偏好：{member.riskPreference}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </InfoCard>

      <InfoCard title="本地数据">
        <div className="action-row">
          {/* ✅ 测试模式：显示测试入口 */}
          {isTestMode && (
            <Link className="action-link" to="/testing">
              打开测试入口
            </Link>
          )}
          
          {/* ✅ 测试模式：显示数据库查看器 */}
          {isTestMode && (
            <Link className="action-link" to="/db-viewer">
              数据库查看器
            </Link>
          )}
          
          <button className="ghost-button" type="button" onClick={handleClearLocalData}>
            清空本地测试数据
          </button>
        </div>
      </InfoCard>

      {/* ✅ 新增：模式切换卡片 */}
      <InfoCard 
        title="应用模式" 
        hint={isTestMode ? "🧪 测试模式" : "👤 用户模式"}
      >
        <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "12px" }}>
          {isTestMode 
            ? "当前处于测试模式，可以使用测试数据和调试工具。" 
            : "当前处于用户模式，仅显示核心业务功能。"}
        </p>
        <div className="action-row">
          {isTestMode ? (
            <button 
              className="ghost-button" 
              type="button" 
              onClick={switchToUserMode}
            >
              切换到用户模式
            </button>
          ) : (
            <button 
              className="ghost-button" 
              type="button" 
              onClick={switchToTestMode}
            >
              切换到测试模式
            </button>
          )}
        </div>
      </InfoCard>
    </PageShell>
  );
}
