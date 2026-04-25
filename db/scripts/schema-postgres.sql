-- 家庭资产管理 MVP PostgreSQL DDL
-- 说明：
-- 1. 该版本覆盖核心表和建议预留表
-- 2. 默认使用 UUID 主键
-- 3. 所有业务表保留 family_id 作为家庭治理单元的隔离键

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================
-- 通用更新时间函数
-- =========================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================
-- 枚举类型
-- =========================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'family_stage_enum') THEN
        CREATE TYPE family_stage_enum AS ENUM (
            'newlywed',
            'childraising',
            'education',
            'wealth_accumulation',
            'retirement',
            'legacy'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'decision_mode_enum') THEN
        CREATE TYPE decision_mode_enum AS ENUM (
            'joint',
            'primary_decider',
            'consultative'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'record_status_enum') THEN
        CREATE TYPE record_status_enum AS ENUM (
            'active',
            'inactive',
            'archived'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'role_in_family_enum') THEN
        CREATE TYPE role_in_family_enum AS ENUM (
            'self',
            'spouse',
            'child',
            'parent',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'employment_status_enum') THEN
        CREATE TYPE employment_status_enum AS ENUM (
            'employed',
            'self_employed',
            'retired',
            'student',
            'unemployed'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'risk_preference_enum') THEN
        CREATE TYPE risk_preference_enum AS ENUM (
            'conservative',
            'balanced',
            'growth'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'goal_type_enum') THEN
        CREATE TYPE goal_type_enum AS ENUM (
            'education',
            'retirement',
            'housing',
            'emergency',
            'travel',
            'business',
            'care',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rigidity_type_enum') THEN
        CREATE TYPE rigidity_type_enum AS ENUM (
            'mandatory',
            'important',
            'optional'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_type_enum') THEN
        CREATE TYPE account_type_enum AS ENUM (
            'cash',
            'debit',
            'credit',
            'brokerage',
            'pension',
            'insurance_cash_value',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'liquidity_level_enum') THEN
        CREATE TYPE liquidity_level_enum AS ENUM (
            'high',
            'medium',
            'low'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'asset_type_enum') THEN
        CREATE TYPE asset_type_enum AS ENUM (
            'cash',
            'deposit',
            'bond',
            'fund',
            'stock',
            'house',
            'insurance',
            'pension',
            'gold',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'asset_bucket_enum') THEN
        CREATE TYPE asset_bucket_enum AS ENUM (
            'survival',
            'stability',
            'growth',
            'legacy'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'risk_level_enum') THEN
        CREATE TYPE risk_level_enum AS ENUM (
            'low',
            'medium',
            'high'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'liability_type_enum') THEN
        CREATE TYPE liability_type_enum AS ENUM (
            'mortgage',
            'consumer_loan',
            'car_loan',
            'business_loan',
            'credit_card',
            'private_loan',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'cashflow_type_enum') THEN
        CREATE TYPE cashflow_type_enum AS ENUM (
            'income',
            'expense',
            'transfer'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'cashflow_source_enum') THEN
        CREATE TYPE cashflow_source_enum AS ENUM (
            'manual',
            'import',
            'ai_inferred'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'member_goal_relation_enum') THEN
        CREATE TYPE member_goal_relation_enum AS ENUM (
            'owner',
            'beneficiary',
            'supporter',
            'dependent'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'analysis_type_enum') THEN
        CREATE TYPE analysis_type_enum AS ENUM (
            'financial_report',
            'risk_scan',
            'allocation_plan',
            'qa_session'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'analysis_status_enum') THEN
        CREATE TYPE analysis_status_enum AS ENUM (
            'pending',
            'running',
            'completed',
            'failed'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trigger_source_enum') THEN
        CREATE TYPE trigger_source_enum AS ENUM (
            'manual',
            'scheduled',
            'agent',
            'system_event'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'analysis_output_type_enum') THEN
        CREATE TYPE analysis_output_type_enum AS ENUM (
            'balance_sheet',
            'cashflow_report',
            'risk_report',
            'allocation_recommendation',
            'action_plan',
            'qa_answer'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'action_type_enum') THEN
        CREATE TYPE action_type_enum AS ENUM (
            'fund_emergency',
            'rebalance_assets',
            'buy_insurance',
            'reduce_debt',
            'adjust_budget',
            'create_goal_plan',
            'other'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'priority_level_enum') THEN
        CREATE TYPE priority_level_enum AS ENUM (
            'low',
            'medium',
            'high',
            'critical'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'action_status_enum') THEN
        CREATE TYPE action_status_enum AS ENUM (
            'pending',
            'accepted',
            'rejected',
            'done',
            'expired'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'severity_enum') THEN
        CREATE TYPE severity_enum AS ENUM (
            'info',
            'warning',
            'high',
            'critical'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_type_enum') THEN
        CREATE TYPE session_type_enum AS ENUM (
            'family_cfo',
            'risk_consult',
            'goal_planning'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assistant_role_enum') THEN
        CREATE TYPE assistant_role_enum AS ENUM (
            'system',
            'user',
            'assistant',
            'tool'
        );
    END IF;
END $$;

-- =========================
-- 核心表
-- =========================

CREATE TABLE IF NOT EXISTS families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    family_stage family_stage_enum NOT NULL DEFAULT 'wealth_accumulation',
    base_currency CHAR(3) NOT NULL DEFAULT 'CNY',
    country_code CHAR(2),
    timezone TEXT NOT NULL DEFAULT 'Asia/Shanghai',
    decision_mode decision_mode_enum NOT NULL DEFAULT 'joint',
    status record_status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    name TEXT NOT NULL,
    role_in_family role_in_family_enum NOT NULL,
    birth_date DATE,
    gender TEXT,
    marital_role TEXT,
    is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
    employment_status employment_status_enum,
    annual_income NUMERIC(18,2) NOT NULL DEFAULT 0,
    income_stability_score SMALLINT NOT NULL DEFAULT 50 CHECK (income_stability_score BETWEEN 0 AND 100),
    risk_preference risk_preference_enum NOT NULL DEFAULT 'balanced',
    health_status TEXT,
    dependency_level SMALLINT NOT NULL DEFAULT 0 CHECK (dependency_level BETWEEN 0 AND 100),
    care_responsibility_level SMALLINT NOT NULL DEFAULT 0 CHECK (care_responsibility_level BETWEEN 0 AND 100),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    name TEXT NOT NULL,
    goal_type goal_type_enum NOT NULL,
    target_amount NUMERIC(18,2) NOT NULL CHECK (target_amount >= 0),
    target_date DATE,
    priority_score SMALLINT NOT NULL DEFAULT 50 CHECK (priority_score BETWEEN 1 AND 100),
    rigidity_type rigidity_type_enum NOT NULL DEFAULT 'important',
    target_member_id UUID REFERENCES members(id),
    owner_member_id UUID REFERENCES members(id),
    current_funded_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (current_funded_amount >= 0),
    funding_gap NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (funding_gap >= 0),
    status record_status_enum NOT NULL DEFAULT 'active',
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    name TEXT NOT NULL,
    account_type account_type_enum NOT NULL,
    institution_name TEXT,
    currency CHAR(3) NOT NULL DEFAULT 'CNY',
    owner_member_id UUID REFERENCES members(id),
    current_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
    liquidity_level liquidity_level_enum NOT NULL DEFAULT 'high',
    is_joint_account BOOLEAN NOT NULL DEFAULT FALSE,
    status record_status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    account_id UUID REFERENCES accounts(id),
    name TEXT NOT NULL,
    asset_type asset_type_enum NOT NULL,
    asset_bucket asset_bucket_enum NOT NULL,
    owner_member_id UUID REFERENCES members(id),
    current_value NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (current_value >= 0),
    cost_basis NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (cost_basis >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'CNY',
    expected_return_rate NUMERIC(7,4),
    risk_level risk_level_enum NOT NULL DEFAULT 'medium',
    liquidity_level liquidity_level_enum NOT NULL DEFAULT 'medium',
    goal_id UUID REFERENCES goals(id),
    is_pledged BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS liabilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    name TEXT NOT NULL,
    liability_type liability_type_enum NOT NULL,
    owner_member_id UUID REFERENCES members(id),
    principal_balance NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (principal_balance >= 0),
    interest_rate NUMERIC(7,4) CHECK (interest_rate >= 0),
    monthly_payment NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (monthly_payment >= 0),
    maturity_date DATE,
    secured_by_asset_id UUID REFERENCES assets(id),
    purpose TEXT,
    risk_level risk_level_enum NOT NULL DEFAULT 'medium',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS cashflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    account_id UUID REFERENCES accounts(id),
    member_id UUID REFERENCES members(id),
    flow_type cashflow_type_enum NOT NULL,
    category_level_1 TEXT NOT NULL,
    category_level_2 TEXT,
    amount NUMERIC(18,2) NOT NULL CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'CNY',
    occurred_at TIMESTAMPTZ NOT NULL,
    is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
    counterparty TEXT,
    notes TEXT,
    source cashflow_source_enum NOT NULL DEFAULT 'manual',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS member_goal_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    member_id UUID NOT NULL REFERENCES members(id),
    goal_id UUID NOT NULL REFERENCES goals(id),
    relation_type member_goal_relation_enum NOT NULL,
    responsibility_weight NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (responsibility_weight BETWEEN 0 AND 100),
    benefit_weight NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (benefit_weight BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (family_id, member_id, goal_id, relation_type)
);

CREATE TABLE IF NOT EXISTS analysis_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    analysis_type analysis_type_enum NOT NULL,
    input_snapshot_version INTEGER NOT NULL DEFAULT 1,
    status analysis_status_enum NOT NULL DEFAULT 'pending',
    trigger_source trigger_source_enum NOT NULL DEFAULT 'manual',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analysis_outputs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES families(id),
    output_type analysis_output_type_enum NOT NULL,
    summary TEXT,
    score NUMERIC(8,2),
    result_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================
-- 预留表
-- =========================

CREATE TABLE IF NOT EXISTS recommended_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    analysis_run_id UUID REFERENCES analysis_runs(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    action_type action_type_enum NOT NULL,
    priority_level priority_level_enum NOT NULL DEFAULT 'medium',
    status action_status_enum NOT NULL DEFAULT 'pending',
    due_date DATE,
    owner_member_id UUID REFERENCES members(id),
    payload_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rule_hits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
    rule_code TEXT NOT NULL,
    rule_name TEXT NOT NULL,
    severity severity_enum NOT NULL DEFAULT 'warning',
    evidence_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id),
    session_type session_type_enum NOT NULL DEFAULT 'family_cfo',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES assistant_sessions(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES families(id),
    role assistant_role_enum NOT NULL,
    message_text TEXT NOT NULL,
    structured_payload_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================
-- 索引
-- =========================

CREATE INDEX IF NOT EXISTS idx_members_family_id
    ON members (family_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_accounts_family_status
    ON accounts (family_id, status)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_assets_family_bucket
    ON assets (family_id, asset_bucket)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_liabilities_family_type
    ON liabilities (family_id, liability_type)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_cashflows_family_occurred_at
    ON cashflows (family_id, occurred_at DESC)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_cashflows_family_type_occurred_at
    ON cashflows (family_id, flow_type, occurred_at DESC)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_goals_family_status_target_date
    ON goals (family_id, status, target_date)
    WHERE deleted_at IS NULL;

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

-- JSONB 索引
CREATE INDEX IF NOT EXISTS idx_analysis_outputs_result_json_gin
    ON analysis_outputs
    USING GIN (result_json);

CREATE INDEX IF NOT EXISTS idx_rule_hits_evidence_json_gin
    ON rule_hits
    USING GIN (evidence_json);

CREATE INDEX IF NOT EXISTS idx_recommended_actions_payload_json_gin
    ON recommended_actions
    USING GIN (payload_json);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_payload_json_gin
    ON assistant_messages
    USING GIN (structured_payload_json);

-- =========================
-- 跨表一致性触发器
-- =========================

CREATE OR REPLACE FUNCTION ensure_accounts_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.owner_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'owner_member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_goals_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.owner_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'owner_member_id does not belong to family_id';
    END IF;

    IF NEW.target_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.target_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'target_member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_assets_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.owner_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'owner_member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_liabilities_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.owner_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'owner_member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_secured_asset_belongs_to_family()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.secured_by_asset_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM assets a
        WHERE a.id = NEW.secured_by_asset_id
          AND a.family_id = NEW.family_id
          AND a.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'secured_by_asset_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_cashflows_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_recommended_actions_member_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_member_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.owner_member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'owner_member_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_account_belongs_to_family()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.account_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM accounts a
        WHERE a.id = NEW.account_id
          AND a.family_id = NEW.family_id
          AND a.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'account_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_goal_belongs_to_family()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.goal_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM goals g
        WHERE g.id = NEW.goal_id
          AND g.family_id = NEW.family_id
          AND g.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'goal_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_analysis_run_belongs_to_family()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.analysis_run_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM analysis_runs ar
        WHERE ar.id = NEW.analysis_run_id
          AND ar.family_id = NEW.family_id
    ) THEN
        RAISE EXCEPTION 'analysis_run_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_session_belongs_to_family()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM assistant_sessions s
        WHERE s.id = NEW.session_id
          AND s.family_id = NEW.family_id
    ) THEN
        RAISE EXCEPTION 'session_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_member_goal_family_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM members m
        WHERE m.id = NEW.member_id
          AND m.family_id = NEW.family_id
          AND m.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'member_id does not belong to family_id';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM goals g
        WHERE g.id = NEW.goal_id
          AND g.family_id = NEW.family_id
          AND g.deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'goal_id does not belong to family_id';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- updated_at 触发器
DROP TRIGGER IF EXISTS trg_families_set_updated_at ON families;
CREATE TRIGGER trg_families_set_updated_at
BEFORE UPDATE ON families
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_members_set_updated_at ON members;
CREATE TRIGGER trg_members_set_updated_at
BEFORE UPDATE ON members
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_goals_set_updated_at ON goals;
CREATE TRIGGER trg_goals_set_updated_at
BEFORE UPDATE ON goals
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_accounts_set_updated_at ON accounts;
CREATE TRIGGER trg_accounts_set_updated_at
BEFORE UPDATE ON accounts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_assets_set_updated_at ON assets;
CREATE TRIGGER trg_assets_set_updated_at
BEFORE UPDATE ON assets
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_liabilities_set_updated_at ON liabilities;
CREATE TRIGGER trg_liabilities_set_updated_at
BEFORE UPDATE ON liabilities
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_cashflows_set_updated_at ON cashflows;
CREATE TRIGGER trg_cashflows_set_updated_at
BEFORE UPDATE ON cashflows
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_member_goal_links_set_updated_at ON member_goal_links;
CREATE TRIGGER trg_member_goal_links_set_updated_at
BEFORE UPDATE ON member_goal_links
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_analysis_runs_set_updated_at ON analysis_runs;
CREATE TRIGGER trg_analysis_runs_set_updated_at
BEFORE UPDATE ON analysis_runs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_recommended_actions_set_updated_at ON recommended_actions;
CREATE TRIGGER trg_recommended_actions_set_updated_at
BEFORE UPDATE ON recommended_actions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- family 一致性触发器
DROP TRIGGER IF EXISTS trg_accounts_owner_member_family ON accounts;
CREATE TRIGGER trg_accounts_owner_member_family
BEFORE INSERT OR UPDATE ON accounts
FOR EACH ROW EXECUTE FUNCTION ensure_accounts_member_family_consistency();

DROP TRIGGER IF EXISTS trg_goals_target_member_family ON goals;
CREATE TRIGGER trg_goals_target_member_family
BEFORE INSERT OR UPDATE ON goals
FOR EACH ROW EXECUTE FUNCTION ensure_goals_member_family_consistency();

DROP TRIGGER IF EXISTS trg_assets_owner_member_family ON assets;
CREATE TRIGGER trg_assets_owner_member_family
BEFORE INSERT OR UPDATE ON assets
FOR EACH ROW EXECUTE FUNCTION ensure_assets_member_family_consistency();

DROP TRIGGER IF EXISTS trg_assets_account_family ON assets;
CREATE TRIGGER trg_assets_account_family
BEFORE INSERT OR UPDATE ON assets
FOR EACH ROW EXECUTE FUNCTION ensure_account_belongs_to_family();

DROP TRIGGER IF EXISTS trg_assets_goal_family ON assets;
CREATE TRIGGER trg_assets_goal_family
BEFORE INSERT OR UPDATE ON assets
FOR EACH ROW EXECUTE FUNCTION ensure_goal_belongs_to_family();

DROP TRIGGER IF EXISTS trg_liabilities_owner_member_family ON liabilities;
CREATE TRIGGER trg_liabilities_owner_member_family
BEFORE INSERT OR UPDATE ON liabilities
FOR EACH ROW EXECUTE FUNCTION ensure_liabilities_member_family_consistency();

DROP TRIGGER IF EXISTS trg_liabilities_secured_asset_family ON liabilities;
CREATE TRIGGER trg_liabilities_secured_asset_family
BEFORE INSERT OR UPDATE ON liabilities
FOR EACH ROW EXECUTE FUNCTION ensure_secured_asset_belongs_to_family();

DROP TRIGGER IF EXISTS trg_cashflows_member_family ON cashflows;
CREATE TRIGGER trg_cashflows_member_family
BEFORE INSERT OR UPDATE ON cashflows
FOR EACH ROW EXECUTE FUNCTION ensure_cashflows_member_family_consistency();

DROP TRIGGER IF EXISTS trg_cashflows_account_family ON cashflows;
CREATE TRIGGER trg_cashflows_account_family
BEFORE INSERT OR UPDATE ON cashflows
FOR EACH ROW EXECUTE FUNCTION ensure_account_belongs_to_family();

DROP TRIGGER IF EXISTS trg_member_goal_links_family_consistency ON member_goal_links;
CREATE TRIGGER trg_member_goal_links_family_consistency
BEFORE INSERT OR UPDATE ON member_goal_links
FOR EACH ROW EXECUTE FUNCTION ensure_member_goal_family_consistency();

DROP TRIGGER IF EXISTS trg_analysis_outputs_run_family ON analysis_outputs;
CREATE TRIGGER trg_analysis_outputs_run_family
BEFORE INSERT OR UPDATE ON analysis_outputs
FOR EACH ROW EXECUTE FUNCTION ensure_analysis_run_belongs_to_family();

DROP TRIGGER IF EXISTS trg_recommended_actions_run_family ON recommended_actions;
CREATE TRIGGER trg_recommended_actions_run_family
BEFORE INSERT OR UPDATE ON recommended_actions
FOR EACH ROW EXECUTE FUNCTION ensure_analysis_run_belongs_to_family();

DROP TRIGGER IF EXISTS trg_recommended_actions_owner_member_family ON recommended_actions;
CREATE TRIGGER trg_recommended_actions_owner_member_family
BEFORE INSERT OR UPDATE ON recommended_actions
FOR EACH ROW EXECUTE FUNCTION ensure_recommended_actions_member_family_consistency();

DROP TRIGGER IF EXISTS trg_rule_hits_run_family ON rule_hits;
CREATE TRIGGER trg_rule_hits_run_family
BEFORE INSERT OR UPDATE ON rule_hits
FOR EACH ROW EXECUTE FUNCTION ensure_analysis_run_belongs_to_family();

DROP TRIGGER IF EXISTS trg_assistant_messages_session_family ON assistant_messages;
CREATE TRIGGER trg_assistant_messages_session_family
BEFORE INSERT OR UPDATE ON assistant_messages
FOR EACH ROW EXECUTE FUNCTION ensure_session_belongs_to_family();
