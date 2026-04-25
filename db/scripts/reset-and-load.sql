\echo '==> Resetting database objects in current database'

-- 注意：
-- 1. 本脚本依赖 psql 执行，因为使用了 \i 和 \echo
-- 2. 请在目标数据库中执行，不会自动切换数据库
-- 3. 会清空 public schema 下现有对象，请勿对生产库执行

\set ON_ERROR_STOP on

BEGIN;

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO CURRENT_USER;
GRANT ALL ON SCHEMA public TO public;

COMMIT;

\echo '==> Loading schema-postgres.sql'
\i schema-postgres.sql

\echo '==> Loading seed.sql'
\i seed.sql

\echo '==> Verifying seeded data'
SELECT 'families' AS table_name, COUNT(*) AS row_count FROM families
UNION ALL
SELECT 'members', COUNT(*) FROM members
UNION ALL
SELECT 'goals', COUNT(*) FROM goals
UNION ALL
SELECT 'accounts', COUNT(*) FROM accounts
UNION ALL
SELECT 'assets', COUNT(*) FROM assets
UNION ALL
SELECT 'liabilities', COUNT(*) FROM liabilities
UNION ALL
SELECT 'cashflows', COUNT(*) FROM cashflows
UNION ALL
SELECT 'member_goal_links', COUNT(*) FROM member_goal_links
UNION ALL
SELECT 'analysis_runs', COUNT(*) FROM analysis_runs
UNION ALL
SELECT 'analysis_outputs', COUNT(*) FROM analysis_outputs
UNION ALL
SELECT 'rule_hits', COUNT(*) FROM rule_hits
UNION ALL
SELECT 'recommended_actions', COUNT(*) FROM recommended_actions
UNION ALL
SELECT 'assistant_sessions', COUNT(*) FROM assistant_sessions
UNION ALL
SELECT 'assistant_messages', COUNT(*) FROM assistant_messages
ORDER BY table_name;

\echo '==> Reset and load completed successfully'
