CREATE TABLE IF NOT EXISTS search_sessions (
    id UUID PRIMARY KEY,
    user_role VARCHAR(32) NOT NULL,
    filters JSONB NOT NULL,
    comment TEXT,
    total_found INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES search_sessions(id) ON DELETE CASCADE,
    company_name VARCHAR(512) NOT NULL,
    inn VARCHAR(12),
    ogrn VARCHAR(15),
    segment VARCHAR(64) NOT NULL,
    region VARCHAR(256),
    source VARCHAR(64) NOT NULL,
    score INTEGER NOT NULL,
    score_breakdown JSONB NOT NULL DEFAULT '[]',
    turnover_mln NUMERIC(14, 2),
    employees INTEGER,
    website VARCHAR(512),
    contact_name VARCHAR(256),
    contact_phone VARCHAR(64),
    contact_email VARCHAR(256),
    okved_codes JSONB NOT NULL DEFAULT '[]',
    raw_data JSONB NOT NULL DEFAULT '{}',
    updated_at_source TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_session_score ON leads(session_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_leads_inn ON leads(inn);
