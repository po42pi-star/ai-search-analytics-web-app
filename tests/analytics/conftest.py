import pytest

from core.config.settings import Settings


@pytest.fixture
def settings(tmp_path):
    return Settings.model_construct(
        openai_api_key="",
        rag_docs_path=tmp_path / "rag_docs",
        chroma_persist_path=tmp_path / "chroma",
        disk_cache_path=tmp_path / "diskcache",
        analytics_db_path=tmp_path / "analytics.db",
        database_url="postgresql+asyncpg://nevatom:nevatom@localhost:5432/lead_search",
        search_use_live_sources=False,
        analytics_batch_max=5,
        analytics_questions_count=10,
    )
