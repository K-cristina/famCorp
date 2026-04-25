import { useEffect, useState, useMemo } from "react";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { Account, Asset, Cashflow, Liability, Goal } from "@/types/entities";

export function AssetsPage() {
  const {
    ready,
    familyRepository,
    goalRepository,
    accountRepository,
    assetRepository,
    cashflowRepository,
    liabilityRepository,
  } = useAppServices();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);
  const [cashflows, setCashflows] = useState<Cashflow[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<Account["accountType"]>("debit");
  const [accountBalanceInput, setAccountBalanceInput] = useState("");

  const [assetName, setAssetName] = useState("");
  const [assetType, setAssetType] = useState<Asset["assetType"]>("fund");
  const [assetBucket, setAssetBucket] = useState<Asset["assetBucket"]>("stability");
  const [assetValueInput, setAssetValueInput] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  
  // 编辑模式状态
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [editGoalId, setEditGoalId] = useState<string>("");

  const [liabilityName, setLiabilityName] = useState("");
  const [liabilityType, setLiabilityType] = useState<Liability["liabilityType"]>("mortgage");
  const [liabilityBalanceInput, setLiabilityBalanceInput] = useState("");

  const [cashflowType, setCashflowType] = useState<Cashflow["flowType"]>("expense");
  const [cashflowCategory, setCashflowCategory] = useState("");
  const [cashflowAmountInput, setCashflowAmountInput] = useState("");
  const [cashflowDate, setCashflowDate] = useState(new Date().toISOString().slice(0, 10));

  async function loadData() {
    if (!ready) {
      return;
    }
    setLoading(true);
    const family = await familyRepository.getCurrentFamily();
    if (!family) {
      setFamilyId(null);
      setAccounts([]);
      setAssets([]);
      setLiabilities([]);
      setCashflows([]);
      setGoals([]);
      setLoading(false);
      return;
    }
    const currentMonth = new Date().toISOString().slice(0, 7);
    const [nextAccounts, nextAssets, nextLiabilities, nextCashflows, nextGoals] = await Promise.all([
      accountRepository.listByFamily(family.id),
      assetRepository.listByFamily(family.id),
      liabilityRepository.listByFamily(family.id),
      cashflowRepository.listByFamily(family.id, { month: currentMonth }),
      goalRepository.listByFamily(family.id),
    ]);
    setFamilyId(family.id);
    setAccounts(nextAccounts);
    setAssets(nextAssets);
    setLiabilities(nextLiabilities);
    setCashflows(nextCashflows);
    // 只显示活跃状态的目标
    setGoals(nextGoals.filter((goal) => goal.status === "active"));
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, [ready]);

  async function handleCreateAccount() {
    if (!familyId || !accountName.trim()) return;
    await accountRepository.create({
      familyId,
      name: accountName.trim(),
      accountType,
      currentBalance: Number(accountBalanceInput || 0),
    });
    setAccountName("");
    setAccountBalanceInput("");
    await loadData();
  }

  async function handleCreateAsset() {
    if (!familyId || !assetName.trim()) return;
    await assetRepository.create({
      familyId,
      name: assetName.trim(),
      assetType,
      assetBucket,
      currentValue: Number(assetValueInput || 0),
      costBasis: Number(assetValueInput || 0),
      goalId: selectedGoalId || null, // 关联目标 ID，空字符串转为 null
    });
    setAssetName("");
    setAssetValueInput("");
    setSelectedGoalId(""); // 重置选择
    await loadData();
  }

  async function handleCreateLiability() {
    if (!familyId || !liabilityName.trim()) return;
    await liabilityRepository.create({
      familyId,
      name: liabilityName.trim(),
      liabilityType,
      principalBalance: Number(liabilityBalanceInput || 0),
    });
    setLiabilityName("");
    setLiabilityBalanceInput("");
    await loadData();
  }

  async function handleCreateCashflow() {
    if (!familyId || !cashflowCategory.trim()) return;
    await cashflowRepository.create({
      familyId,
      flowType: cashflowType,
      categoryLevel1: cashflowCategory.trim(),
      amount: Number(cashflowAmountInput || 0),
      occurredAt: `${cashflowDate}T00:00:00.000Z`,
    });
    setCashflowCategory("");
    setCashflowAmountInput("");
    setCashflowType("expense");
    await loadData();
  }

  // 开始编辑资产关联
  function handleStartEditAsset(asset: Asset) {
    setEditingAssetId(asset.id);
    setEditGoalId(asset.goalId || "");
  }

  // 保存编辑
  async function handleSaveEditAsset(assetId: string) {
    try {
      await assetRepository.update(assetId, {
        goalId: editGoalId || null,
      });
      setEditingAssetId(null);
      setEditGoalId("");
      await loadData();
    } catch (error) {
      console.error("更新资产关联失败:", error);
      alert("更新失败，请重试");
    }
  }

  // 取消编辑
  function handleCancelEdit() {
    setEditingAssetId(null);
    setEditGoalId("");
  }

  const totalAccounts = accounts.reduce((sum, item) => sum + item.currentBalance, 0);
  const totalAssets = assets.reduce((sum, item) => sum + item.currentValue, 0);
  const totalLiabilities = liabilities.reduce((sum, item) => sum + item.principalBalance, 0);

  // 创建目标名称映射表
  const goalNameById = useMemo(
    () => new Map(goals.map((goal) => [goal.id, goal.name])),
    [goals]
  );

  // 计算每个目标的进度百分比
  const goalProgressMap = useMemo(() => {
    const map = new Map<string, number>();
    goals.forEach((goal) => {
      if (goal.targetAmount > 0) {
        // 计算已关联该目标的资产总额
        const linkedAssets = assets.filter((asset) => asset.goalId === goal.id);
        const fundedAmount = linkedAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
        const progressPercent = Math.min(100, Math.round((fundedAmount / goal.targetAmount) * 100));
        map.set(goal.id, progressPercent);
      } else {
        map.set(goal.id, 0);
      }
    });
    return map;
  }, [goals, assets]);

  // 根据资产类型智能推荐目标
  function recommendGoalForAsset(assetType: Asset["assetType"]): string | null {
    // 智能推荐逻辑
    switch (assetType) {
      case "cash":
      case "deposit":
        // 现金/存款 → 推荐应急金
        const emergencyGoal = goals.find((g) => g.goalType === "emergency");
        return emergencyGoal?.id || null;
      case "fund":
      case "stock":
        // 基金/股票 → 推荐教育金或养老金
        const educationGoal = goals.find((g) => g.goalType === "education");
        const retirementGoal = goals.find((g) => g.goalType === "retirement");
        return educationGoal?.id || retirementGoal?.id || null;
      case "house":
        // 房产 → 推荐换房首付
        const housingGoal = goals.find((g) => g.goalType === "housing");
        return housingGoal?.id || null;
      case "gold":
        // 黄金 → 推荐换房首付或养老金
        const housingOrRetirement = goals.find((g) => g.goalType === "housing" || g.goalType === "retirement");
        return housingOrRetirement?.id || null;
      default:
        return null;
    }
  }

  return (
    <PageShell
      title="资产与流水"
      subtitle="统一管理账户、资产、负债和现金流。"
    >
      <InfoCard title="资产总览" hint={loading ? "加载中" : "本地汇总"}>
        <div className="detail-list">
          <p>账户余额合计：¥{totalAccounts.toLocaleString("zh-CN")}</p>
          <p>资产价值合计：¥{totalAssets.toLocaleString("zh-CN")}</p>
          <p>负债余额合计：¥{totalLiabilities.toLocaleString("zh-CN")}</p>
        </div>
      </InfoCard>

      <InfoCard title="账户">
        <div className="form-grid">
          <label className="field">
            <span>账户名称</span>
            <input value={accountName} onChange={(e) => setAccountName(e.target.value)} />
          </label>
          <label className="field">
            <span>账户类型</span>
            <select value={accountType} onChange={(e) => setAccountType(e.target.value as Account["accountType"])}>
              <option value="cash">现金</option>
              <option value="debit">储蓄卡</option>
              <option value="credit">信用卡</option>
              <option value="brokerage">券商账户</option>
              <option value="pension">养老金</option>
              <option value="insurance_cash_value">保单现金价值</option>
              <option value="other">其他</option>
            </select>
          </label>
          <label className="field">
            <span>当前余额</span>
            <input value={accountBalanceInput} onChange={(e) => setAccountBalanceInput(e.target.value)} inputMode="decimal" />
          </label>
        </div>
        <div className="action-row">
          <button className="primary-button" type="button" onClick={handleCreateAccount} disabled={!familyId}>
            新增账户
          </button>
        </div>
        <div className="stack-list">
          {accounts.map((account) => (
            <div key={account.id} className="editor-card">
              <div className="detail-list">
                <p>{account.name}</p>
                <p>{account.accountType}</p>
                <p>¥{account.currentBalance.toLocaleString("zh-CN")}</p>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>

      <InfoCard title="资产">
        <div className="form-grid">
          <label className="field">
            <span>资产名称</span>
            <input value={assetName} onChange={(e) => setAssetName(e.target.value)} />
          </label>
          <label className="field">
            <span>资产类型</span>
            <select value={assetType} onChange={(e) => setAssetType(e.target.value as Asset["assetType"])}>
              <option value="cash">现金</option>
              <option value="deposit">存款</option>
              <option value="fund">基金</option>
              <option value="stock">股票</option>
              <option value="house">房产</option>
              <option value="insurance">保险</option>
              <option value="pension">养老金</option>
              <option value="gold">黄金</option>
              <option value="other">其他</option>
            </select>
          </label>
          <label className="field">
            <span>资产桶</span>
            <select value={assetBucket} onChange={(e) => setAssetBucket(e.target.value as Asset["assetBucket"])}>
              <option value="survival">生存保障</option>
              <option value="stability">稳定发展</option>
              <option value="growth">增值投资</option>
              <option value="legacy">代际传承</option>
            </select>
          </label>
          <label className="field">
            <span>当前价值</span>
            <input value={assetValueInput} onChange={(e) => setAssetValueInput(e.target.value)} inputMode="decimal" />
          </label>
          <label className="field">
            <span>关联目标</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select 
                value={selectedGoalId} 
                onChange={(e) => setSelectedGoalId(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">不关联目标</option>
                {goals.map((goal) => {
                  const progressPercent = goalProgressMap.get(goal.id) || 0;
                  return (
                    <option key={goal.id} value={goal.id}>
                      {goal.name} (进度: {progressPercent}%)
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  const recommended = recommendGoalForAsset(assetType);
                  if (recommended) {
                    setSelectedGoalId(recommended);
                  } else {
                    alert("暂无推荐目标");
                  }
                }}
                title="智能推荐目标"
                style={{ whiteSpace: 'nowrap' }}
              >
                🎯 智能推荐
              </button>
            </div>
          </label>
        </div>
        <div className="action-row">
          <button className="primary-button" type="button" onClick={handleCreateAsset} disabled={!familyId}>
            新增资产
          </button>
        </div>
        <div className="stack-list">
          {assets.map((asset) => {
            const isEditing = editingAssetId === asset.id;
            const goalName = asset.goalId ? goalNameById.get(asset.goalId) : null;
            
            return (
              <div key={asset.id} className="editor-card">
                <div className="detail-list">
                  <p><strong>{asset.name}</strong></p>
                  <p>{asset.assetType} · {asset.assetBucket}</p>
                  <p>¥{asset.currentValue.toLocaleString("zh-CN")}</p>
                  
                  {/* P0: 显示关联目标 */}
                  {isEditing ? (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px' }}>
                      <select
                        value={editGoalId}
                        onChange={(e) => setEditGoalId(e.target.value)}
                        style={{ flex: 1 }}
                      >
                        <option value="">不关联目标</option>
                        {goals.map((goal) => {
                          const progressPercent = goalProgressMap.get(goal.id) || 0;
                          return (
                            <option key={goal.id} value={goal.id}>
                              {goal.name} (进度: {progressPercent}%)
                            </option>
                          );
                        })}
                      </select>
                      <button
                        className="primary-button"
                        onClick={() => handleSaveEditAsset(asset.id)}
                        style={{ padding: '4px 12px', fontSize: '12px' }}
                      >
                        保存
                      </button>
                      <button
                        className="ghost-button"
                        onClick={handleCancelEdit}
                        style={{ padding: '4px 12px', fontSize: '12px' }}
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <p style={{ marginTop: '8px', color: asset.goalId ? '#52c41a' : '#999' }}>
                      {asset.goalId ? `✅ 关联: ${goalName}` : "❌ 未关联"}
                      {!asset.goalId && (
                        <button
                          className="action-link"
                          onClick={() => handleStartEditAsset(asset)}
                          style={{ marginLeft: '12px', fontSize: '12px' }}
                        >
                          编辑关联
                        </button>
                      )}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </InfoCard>

      <InfoCard title="负债">
        <div className="form-grid">
          <label className="field">
            <span>负债名称</span>
            <input value={liabilityName} onChange={(e) => setLiabilityName(e.target.value)} />
          </label>
          <label className="field">
            <span>负债类型</span>
            <select
              value={liabilityType}
              onChange={(e) => setLiabilityType(e.target.value as Liability["liabilityType"])}
            >
              <option value="mortgage">房贷</option>
              <option value="consumer_loan">消费贷</option>
              <option value="car_loan">车贷</option>
              <option value="business_loan">经营贷</option>
              <option value="credit_card">信用卡</option>
              <option value="private_loan">私人借款</option>
              <option value="other">其他</option>
            </select>
          </label>
          <label className="field">
            <span>剩余本金</span>
            <input
              value={liabilityBalanceInput}
              onChange={(e) => setLiabilityBalanceInput(e.target.value)}
              inputMode="decimal"
            />
          </label>
        </div>
        <div className="action-row">
          <button className="primary-button" type="button" onClick={handleCreateLiability} disabled={!familyId}>
            新增负债
          </button>
        </div>
        <div className="stack-list">
          {liabilities.map((liability) => (
            <div key={liability.id} className="editor-card">
              <div className="detail-list">
                <p>{liability.name}</p>
                <p>{liability.liabilityType}</p>
                <p>¥{liability.principalBalance.toLocaleString("zh-CN")}</p>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>
      <InfoCard title="流水">
        <div className="form-grid">
          <label className="field">
            <span>流水类型</span>
            <select value={cashflowType} onChange={(e) => setCashflowType(e.target.value as Cashflow["flowType"])}>
              <option value="income">收入</option>
              <option value="expense">支出</option>
              <option value="transfer">转账</option>
            </select>
          </label>
          <label className="field">
            <span>分类</span>
            <input value={cashflowCategory} onChange={(e) => setCashflowCategory(e.target.value)} />
          </label>
          <label className="field">
            <span>金额</span>
            <input value={cashflowAmountInput} onChange={(e) => setCashflowAmountInput(e.target.value)} inputMode="decimal" />
          </label>
          <label className="field">
            <span>日期</span>
            <input value={cashflowDate} onChange={(e) => setCashflowDate(e.target.value)} type="date" />
          </label>
        </div>
        <div className="action-row">
          <button className="primary-button" type="button" onClick={handleCreateCashflow} disabled={!familyId}>
            新增流水
          </button>
        </div>
        <div className="stack-list">
          {cashflows.map((cashflow) => (
            <div key={cashflow.id} className="editor-card">
              <div className="detail-list">
                <p>{cashflow.categoryLevel1}</p>
                <p>{cashflow.flowType} · {cashflow.occurredAt.slice(0, 10)}</p>
                <p>¥{cashflow.amount.toLocaleString("zh-CN")}</p>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>
    </PageShell>
  );
}
