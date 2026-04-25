-- 家庭资产管理 MVP SQLite Schema
-- 适用场景：
-- 1. 手机 H5 前端本地优先存储
-- 2. 使用 SQLite 思维建模，便于后续迁移到 PostgreSQL
-- 3. 可用于 sql.js / SQLite WASM，或作为 IndexedDB 的结构参考

PRAGMA foreign_keys = ON;

-- =========================
-- 说明
-- =========================
--
-- SQLite 与 PostgreSQL 的主要差异：
-- 1. 无原生 ENUM，改用 TEXT + CHECK
-- 2. 无 UUID 类型，统一使用 TEXT 存 UUID 字符串
-- 3. 无 JSONB，统一使用 TEXT 存 JSON 字符串
-- 4. 无 TIMESTAMPTZ，统一使用 ISO8601 TEXT 时间
-- 5. 复杂触发器能力较弱，MVP 中部分跨表一致性建议在应用层校验

-- =========================
-- 核心表
-- =========================

CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    family_stage TEXT NOT NULL DEFAULT 'wealth_accumulation'
        CHECK (family_stage IN ('newlywed', 'childraising', 'education', 'wealth_accumulation', 'retirement', 'legacy')),
    base_currency TEXT NOT NULL DEFAULT 'CNY'
        CHECK (length(base_currency) = 3),
    country_code TEXT
        CHECK (country_code IS NULL OR length(country_code) = 2),
    timezone TEXT NOT NULL DEFAULT 'Asia/Shanghai',
    decision_mode TEXT NOT NULL DEFAULT 'joint'
        CHECK (decision_mode IN ('joint', 'primary_decider', 'consultative')),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    name TEXT NOT NULL,
    role_in_family TEXT NOT NULL
        CHECK (role_in_family IN ('self', 'spouse', 'child', 'parent', 'other')),
    birth_date TEXT,
    gender TEXT,
    marital_role TEXT,
    is_primary_contact INTEGER NOT NULL DEFAULT 0
        CHECK (is_primary_contact IN (0, 1)),
    employment_status TEXT
        CHECK (employment_status IS NULL OR employment_status IN ('employed', 'self_employed', 'retired', 'student', 'unemployed')),
    annual_income NUMERIC NOT NULL DEFAULT 0
        CHECK (annual_income >= 0),
    income_stability_score INTEGER NOT NULL DEFAULT 50
        CHECK (income_stability_score BETWEEN 0 AND 100),
    risk_preference TEXT NOT NULL DEFAULT 'balanced'
        CHECK (risk_preference IN ('conservative', 'balanced', 'growth')),
    health_status TEXT,
    dependency_level INTEGER NOT NULL DEFAULT 0
        CHECK (dependency_level BETWEEN 0 AND 100),
    care_responsibility_level INTEGER NOT NULL DEFAULT 0
        CHECK (care_responsibility_level BETWEEN 0 AND 100),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id)
);

CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    name TEXT NOT NULL,
    goal_type TEXT NOT NULL
        CHECK (goal_type IN ('education', 'retirement', 'housing', 'emergency', 'travel', 'business', 'care', 'other')),
    target_amount NUMERIC NOT NULL
        CHECK (target_amount >= 0),
    target_date TEXT,
    priority_score INTEGER NOT NULL DEFAULT 50
        CHECK (priority_score BETWEEN 1 AND 100),
    rigidity_type TEXT NOT NULL DEFAULT 'important'
        CHECK (rigidity_type IN ('mandatory', 'important', 'optional')),
    target_member_id TEXT,
    owner_member_id TEXT,
    current_funded_amount NUMERIC NOT NULL DEFAULT 0
        CHECK (current_funded_amount >= 0),
    funding_gap NUMERIC NOT NULL DEFAULT 0
        CHECK (funding_gap >= 0),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
    description TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (target_member_id) REFERENCES members(id),
    FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    name TEXT NOT NULL,
    account_type TEXT NOT NULL
        CHECK (account_type IN ('cash', 'debit', 'credit', 'brokerage', 'pension', 'insurance_cash_value', 'other')),
    institution_name TEXT,
    currency TEXT NOT NULL DEFAULT 'CNY'
        CHECK (length(currency) = 3),
    owner_member_id TEXT,
    current_balance NUMERIC NOT NULL DEFAULT 0,
    liquidity_level TEXT NOT NULL DEFAULT 'high'
        CHECK (liquidity_level IN ('high', 'medium', 'low')),
    is_joint_account INTEGER NOT NULL DEFAULT 0
        CHECK (is_joint_account IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    account_id TEXT,
    name TEXT NOT NULL,
    asset_type TEXT NOT NULL
        CHECK (asset_type IN ('cash', 'deposit', 'bond', 'fund', 'stock', 'house', 'insurance', 'pension', 'gold', 'other')),
    asset_bucket TEXT NOT NULL
        CHECK (asset_bucket IN ('survival', 'stability', 'growth', 'legacy')),
    owner_member_id TEXT,
    current_value NUMERIC NOT NULL DEFAULT 0
        CHECK (current_value >= 0),
    cost_basis NUMERIC NOT NULL DEFAULT 0
        CHECK (cost_basis >= 0),
    currency TEXT NOT NULL DEFAULT 'CNY'
        CHECK (length(currency) = 3),
    expected_return_rate NUMERIC,
    risk_level TEXT NOT NULL DEFAULT 'medium'
        CHECK (risk_level IN ('low', 'medium', 'high')),
    liquidity_level TEXT NOT NULL DEFAULT 'medium'
        CHECK (liquidity_level IN ('high', 'medium', 'low')),
    goal_id TEXT,
    is_pledged INTEGER NOT NULL DEFAULT 0
        CHECK (is_pledged IN (0, 1)),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (owner_member_id) REFERENCES members(id),
    FOREIGN KEY (goal_id) REFERENCES goals(id)
);

CREATE TABLE IF NOT EXISTS liabilities (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    name TEXT NOT NULL,
    liability_type TEXT NOT NULL
        CHECK (liability_type IN ('mortgage', 'consumer_loan', 'car_loan', 'business_loan', 'credit_card', 'private_loan', 'other')),
    owner_member_id TEXT,
    principal_balance NUMERIC NOT NULL DEFAULT 0
        CHECK (principal_balance >= 0),
    interest_rate NUMERIC
        CHECK (interest_rate IS NULL OR interest_rate >= 0),
    monthly_payment NUMERIC NOT NULL DEFAULT 0
        CHECK (monthly_payment >= 0),
    maturity_date TEXT,
    secured_by_asset_id TEXT,
    purpose TEXT,
    risk_level TEXT NOT NULL DEFAULT 'medium'
        CHECK (risk_level IN ('low', 'medium', 'high')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (owner_member_id) REFERENCES members(id),
    FOREIGN KEY (secured_by_asset_id) REFERENCES assets(id)
);

CREATE TABLE IF NOT EXISTS cashflows (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    account_id TEXT,
    member_id TEXT,
    flow_type TEXT NOT NULL
        CHECK (flow_type IN ('income', 'expense', 'transfer')),
    category_level_1 TEXT NOT NULL,
    category_level_2 TEXT,
    amount NUMERIC NOT NULL
        CHECK (amount >= 0),
    currency TEXT NOT NULL DEFAULT 'CNY'
        CHECK (length(currency) = 3),
    occurred_at TEXT NOT NULL,
    is_recurring INTEGER NOT NULL DEFAULT 0
        CHECK (is_recurring IN (0, 1)),
    counterparty TEXT,
    notes TEXT,
    source TEXT NOT NULL DEFAULT 'manual'
        CHECK (source IN ('manual', 'import', 'ai_inferred')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS member_goal_links (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    goal_id TEXT NOT NULL,
    relation_type TEXT NOT NULL
        CHECK (relation_type IN ('owner', 'beneficiary', 'supporter', 'dependent')),
    responsibility_weight NUMERIC NOT NULL DEFAULT 0
        CHECK (responsibility_weight BETWEEN 0 AND 100),
    benefit_weight NUMERIC NOT NULL DEFAULT 0
        CHECK (benefit_weight BETWEEN 0 AND 100),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (member_id) REFERENCES members(id),
    FOREIGN KEY (goal_id) REFERENCES goals(id),
    UNIQUE (family_id, member_id, goal_id, relation_type)
);

CREATE TABLE IF NOT EXISTS analysis_runs (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    analysis_type TEXT NOT NULL
        CHECK (analysis_type IN ('financial_report', 'risk_scan', 'allocation_plan', 'qa_session')),
    input_snapshot_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    trigger_source TEXT NOT NULL DEFAULT 'manual'
        CHECK (trigger_source IN ('manual', 'scheduled', 'agent', 'system_event')),
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (family_id) REFERENCES families(id)
);

CREATE TABLE IF NOT EXISTS analysis_outputs (
    id TEXT PRIMARY KEY,
    analysis_run_id TEXT NOT NULL,
    family_id TEXT NOT NULL,
    output_type TEXT NOT NULL
        CHECK (output_type IN ('balance_sheet', 'cashflow_report', 'risk_report', 'allocation_recommendation', 'action_plan', 'qa_answer')),
    summary TEXT,
    score NUMERIC,
    result_json TEXT NOT NULL DEFAULT '{}',
    version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (analysis_run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE,
    FOREIGN KEY (family_id) REFERENCES families(id)
);

-- =========================
-- 预留表
-- =========================

CREATE TABLE IF NOT EXISTS recommended_actions (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    analysis_run_id TEXT,
    title TEXT NOT NULL,
    action_type TEXT NOT NULL
        CHECK (action_type IN ('fund_emergency', 'rebalance_assets', 'buy_insurance', 'reduce_debt', 'adjust_budget', 'create_goal_plan', 'other')),
    priority_level TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority_level IN ('low', 'medium', 'high', 'critical')),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'rejected', 'done', 'expired')),
    due_date TEXT,
    owner_member_id TEXT,
    payload_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (analysis_run_id) REFERENCES analysis_runs(id) ON DELETE SET NULL,
    FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS rule_hits (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    analysis_run_id TEXT NOT NULL,
    rule_code TEXT NOT NULL,
    rule_name TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'warning'
        CHECK (severity IN ('info', 'warning', 'high', 'critical')),
    evidence_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (analysis_run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assistant_sessions (
    id TEXT PRIMARY KEY,
    family_id TEXT NOT NULL,
    session_type TEXT NOT NULL DEFAULT 'family_cfo'
        CHECK (session_type IN ('family_cfo', 'risk_consult', 'goal_planning')),
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    ended_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (family_id) REFERENCES families(id)
);

CREATE TABLE IF NOT EXISTS assistant_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    family_id TEXT NOT NULL,
    role TEXT NOT NULL
        CHECK (role IN ('system', 'user', 'assistant', 'tool')),
    message_text TEXT NOT NULL,
    structured_payload_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES assistant_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (family_id) REFERENCES families(id)
);

-- =========================
-- 索引
-- =========================

CREATE INDEX IF NOT EXISTS idx_members_family_id
    ON members (family_id);

CREATE INDEX IF NOT EXISTS idx_accounts_family_status
    ON accounts (family_id, status);

CREATE INDEX IF NOT EXISTS idx_assets_family_bucket
    ON assets (family_id, asset_bucket);

CREATE INDEX IF NOT EXISTS idx_liabilities_family_type
    ON liabilities (family_id, liability_type);

CREATE INDEX IF NOT EXISTS idx_cashflows_family_occurred_at
    ON cashflows (family_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_cashflows_family_type_occurred_at
    ON cashflows (family_id, flow_type, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_goals_family_status_target_date
    ON goals (family_id, status, target_date);

CREATE INDEX IF NOT EXISTS idx_analysis_runs_family_type_created_at
    ON analysis_runs (family_id, analysis_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analysis_outputs_run_id
    ON analysis_outputs (analysis_run_id);

CREATE INDEX IF NOT EXISTS idx_analysis_outputs_family_type
    ON analysis_outputs (family_id, output_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_recommended_actions_family_status
    ON recommended_actions (family_id, status, priority_level);

CREATE INDEX IF NOT EXISTS idx_rule_hits_analysis_run_id
    ON rule_hits (analysis_run_id);

CREATE INDEX IF NOT EXISTS idx_assistant_sessions_family_id
    ON assistant_sessions (family_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_session_id
    ON assistant_messages (session_id, created_at);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_family_id
    ON assistant_messages (family_id, created_at DESC);

-- =========================
-- updated_at 触发器
-- =========================

CREATE TRIGGER IF NOT EXISTS trg_families_updated_at
AFTER UPDATE ON families
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE families
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_members_updated_at
AFTER UPDATE ON members
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE members
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_goals_updated_at
AFTER UPDATE ON goals
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE goals
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_accounts_updated_at
AFTER UPDATE ON accounts
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE accounts
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_assets_updated_at
AFTER UPDATE ON assets
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE assets
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_liabilities_updated_at
AFTER UPDATE ON liabilities
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE liabilities
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_cashflows_updated_at
AFTER UPDATE ON cashflows
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE cashflows
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_member_goal_links_updated_at
AFTER UPDATE ON member_goal_links
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE member_goal_links
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_analysis_runs_updated_at
AFTER UPDATE ON analysis_runs
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE analysis_runs
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_recommended_actions_updated_at
AFTER UPDATE ON recommended_actions
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE recommended_actions
    SET updated_at = datetime('now')
    WHERE id = NEW.id;
END;
