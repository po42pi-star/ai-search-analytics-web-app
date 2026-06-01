ALTER TABLE leads ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'new';

CREATE TABLE IF NOT EXISTS analytics_reports (
    id UUID PRIMARY KEY,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    user_role VARCHAR(32) NOT NULL,
    company_name VARCHAR(512) NOT NULL,
    segment VARCHAR(64) NOT NULL,
    score INTEGER NOT NULL,
    region VARCHAR(256),
    report JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_reports_lead ON analytics_reports(lead_id, created_at DESC);

CREATE TABLE IF NOT EXISTS question_sets (
    id UUID PRIMARY KEY,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    analytics_report_id UUID REFERENCES analytics_reports(id) ON DELETE SET NULL,
    segment VARCHAR(64) NOT NULL,
    questions JSONB NOT NULL DEFAULT '[]',
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    used_in_call TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS question_logs (
    id UUID PRIMARY KEY,
    question_set_id UUID NOT NULL REFERENCES question_sets(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    methodology_tag VARCHAR(64),
    category VARCHAR(64),
    source VARCHAR(256),
    used_in_call TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_logs_lead ON question_logs(lead_id);
CREATE INDEX IF NOT EXISTS idx_question_logs_set ON question_logs(question_set_id);
