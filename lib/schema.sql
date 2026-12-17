PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'Retentia',
  brand_domain TEXT NOT NULL DEFAULT 'platform.io'
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  plan_tier TEXT NOT NULL DEFAULT 'Starter',
  seat_limit INTEGER NOT NULL DEFAULT 10,
  report_schedule TEXT NOT NULL DEFAULT 'weekly' CHECK (report_schedule IN ('daily','weekly','monthly')),
  base_score INTEGER NOT NULL DEFAULT 100,
  green_min INTEGER NOT NULL DEFAULT 70,
  yellow_min INTEGER NOT NULL DEFAULT 40,
  renewal_window_days INTEGER NOT NULL DEFAULT 90,
  stale_days INTEGER NOT NULL DEFAULT 30,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- data retention (OBS-0009): days a company may stay suspended before its data is deleted (NULL = keep)
  retention_days INTEGER,
  suspended_at TEXT
);

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS business_units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  -- hierarchy + metadata (older databases get these via additive migration in lib/db.ts)
  parent_bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  country TEXT,
  industry_sector TEXT,
  UNIQUE (tenant_id, name)
);

-- tenant_id NULL + is_super_admin = 1 => platform super admin
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_super_admin INTEGER NOT NULL DEFAULT 0,
  is_company_admin INTEGER NOT NULL DEFAULT 0,
  role_id INTEGER REFERENCES roles(id) ON DELETE SET NULL,
  bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  reports_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- profile (older databases get these via additive migration in lib/db.ts)
  designation TEXT,
  joining_date TEXT,
  date_of_birth TEXT,
  gender TEXT,
  country TEXT,
  avatar_url TEXT,
  -- 1 = must choose a new password at next sign-in (new accounts, admin resets, published defaults)
  must_change_password INTEGER NOT NULL DEFAULT 0,
  -- authenticator-app (TOTP) sign-in, required for the Super Admin
  mfa_secret TEXT,
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_last_step INTEGER
);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_reports_to ON users(reports_to);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  impersonate_tenant_id INTEGER REFERENCES tenants(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  last_activity TEXT,
  -- NULL = fully signed in; 'password' = must set a new password first; 'mfa' = Super Admin code still needed
  stage TEXT
);

-- failed sign-in counters and temporary locks, keyed 'email:<address>' or 'ip:<address>'
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  fails INTEGER NOT NULL,
  window_start TEXT NOT NULL,
  locked_until TEXT
);

-- one-off maintenance steps that have already run on this database
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  bu_id INTEGER REFERENCES business_units(id) ON DELETE SET NULL,
  renewal_date TEXT,
  score REAL,
  status TEXT CHECK (status IN ('green','yellow','red')),
  explain_json TEXT,
  scored_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- customer account hierarchy (older databases get these via additive migration in lib/db.ts;
  -- the (tenant_id, parent_account_id) index is created there too).
  -- NULL parent = top-level (standalone or Parent) account; otherwise a Child of that account, same tenant.
  parent_account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  child_dimension_type TEXT,  -- how a Parent's children are sliced: Geography, Region, Business Unit, Industry Vertical, custom
  child_segment_label TEXT,   -- a Child's slice value: Germany, North, Automobile ...
  UNIQUE (tenant_id, name)
);
CREATE INDEX IF NOT EXISTS idx_accounts_tenant ON accounts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_accounts_owner ON accounts(owner_id);

CREATE TABLE IF NOT EXISTS user_bu_grants (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bu_id INTEGER NOT NULL REFERENCES business_units(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, bu_id)
);

CREATE TABLE IF NOT EXISTS user_account_grants (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, account_id)
);

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('quantitative','qualitative')),
  format TEXT NOT NULL CHECK (format IN ('percent','number','currency','picklist','boolean')),
  options_json TEXT NOT NULL DEFAULT '[]',
  direction TEXT NOT NULL DEFAULT 'higher' CHECK (direction IN ('higher','lower')),
  editable_by TEXT NOT NULL DEFAULT 'admin' CHECK (editable_by IN ('admin','csm')),
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  -- health driver category (older databases get it via additive migration in lib/db.ts)
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('adoption','operational','engagement','sentiment','commercial','other')),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS metric_values (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  metric_id INTEGER NOT NULL REFERENCES metrics(id) ON DELETE CASCADE,
  value_num REAL,
  value_text TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (account_id, metric_id)
);
CREATE INDEX IF NOT EXISTS idx_mv_tenant ON metric_values(tenant_id);

CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  condition_json TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  flag TEXT NOT NULL DEFAULT 'none' CHECK (flag IN ('none','yellow','red')),
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- recommended action shown when the rule fires (older databases get it via additive migration in lib/db.ts)
  recommendation TEXT NOT NULL DEFAULT '',
  -- 1 = open an alert when the rule fires (older databases: set where the rule has a flag)
  raise_alert INTEGER NOT NULL DEFAULT 0,
  -- 'metric' = condition on metric values; 'score_drop' = alert when the score falls drop_points within lookback_days
  kind TEXT NOT NULL DEFAULT 'metric' CHECK (kind IN ('metric','score_drop')),
  drop_points INTEGER,
  lookback_days INTEGER
);

CREATE TABLE IF NOT EXISTS score_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  score REAL NOT NULL,
  status TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sh_account ON score_history(account_id, recorded_at);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL CHECK (scope IN ('platform','company')),
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  actor_id INTEGER,
  actor_email TEXT NOT NULL,
  via_impersonation INTEGER NOT NULL DEFAULT 0,
  action TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_log(tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_account ON audit_log(account_id);

-- early-warning alerts: opened when a rule with raise_alert fires, closed automatically when it stops firing,
-- and worked by people (acknowledge, resolve with a reason, suppress with a reason, reopen).
-- At most one open/acknowledged alert per account and rule.
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  rule_id INTEGER REFERENCES rules(id) ON DELETE SET NULL,
  rule_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rule' CHECK (kind IN ('rule','score_drop')),
  severity TEXT NOT NULL CHECK (severity IN ('red','yellow','info')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved','suppressed')),
  trigger_summary TEXT NOT NULL DEFAULT '',
  recommendation TEXT NOT NULL DEFAULT '',
  category TEXT,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  acknowledged_at TEXT,
  acknowledged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_type TEXT,
  resolution_notes TEXT,
  suppressed_at TEXT,
  suppressed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  suppression_reason TEXT,
  suppression_notes TEXT,
  suppressed_until TEXT,
  auto_closed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant_status ON alerts(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_alerts_account ON alerts(account_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_one_active ON alerts(account_id, rule_id) WHERE status IN ('open','acknowledged');
