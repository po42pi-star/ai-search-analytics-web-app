CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID PRIMARY KEY,
    user_role VARCHAR(32) NOT NULL,
    mode VARCHAR(16) NOT NULL,
    context JSONB NOT NULL DEFAULT '{}',
    last_lead_id UUID,
    last_segment VARCHAR(64),
    recent_queries JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_interactions (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    interaction_type VARCHAR(32) NOT NULL DEFAULT 'chatbot',
    user_role VARCHAR(32) NOT NULL,
    mode VARCHAR(16) NOT NULL,
    lead_id UUID,
    page VARCHAR(64),
    query TEXT NOT NULL,
    answer TEXT,
    retrieved_docs JSONB NOT NULL DEFAULT '[]',
    sources JSONB NOT NULL DEFAULT '[]',
    answer_length INTEGER DEFAULT 0,
    cache_hit BOOLEAN NOT NULL DEFAULT FALSE,
    fallback_used BOOLEAN NOT NULL DEFAULT FALSE,
    retrieval_score_max FLOAT,
    feedback VARCHAR(16),
    feedback_reason VARCHAR(128),
    quick_action_clicked VARCHAR(64),
    escalation_used BOOLEAN NOT NULL DEFAULT FALSE,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_interactions_session ON chat_interactions(session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rag_feedback (
    id UUID PRIMARY KEY,
    interaction_id UUID REFERENCES chat_interactions(id) ON DELETE SET NULL,
    user_role VARCHAR(32) NOT NULL,
    query TEXT NOT NULL,
    feedback VARCHAR(16) NOT NULL,
    reason VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
