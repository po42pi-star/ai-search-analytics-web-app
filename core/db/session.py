from collections.abc import AsyncGenerator
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from core.config.settings import Settings, get_settings
from core.db.models import Base

_engine = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _create_engine(settings: Settings):
    return create_async_engine(
        settings.database_url,
        echo=False,
        pool_pre_ping=True,
    )


def get_session_factory(settings: Settings | None = None) -> async_sessionmaker[AsyncSession]:
    global _engine, _session_factory
    settings = settings or get_settings()
    if _session_factory is None:
        _engine = _create_engine(settings)
        _session_factory = async_sessionmaker(_engine, expire_on_commit=False)
    return _session_factory


async def get_async_session() -> AsyncGenerator[AsyncSession, None]:
    factory = get_session_factory()
    async with factory() as session:
        yield session


async def init_db(settings: Settings | None = None) -> None:
    settings = settings or get_settings()
    engine = _create_engine(settings)
    migrations_dir = Path("migrations")
    if migrations_dir.exists():
        async with engine.begin() as conn:
            for migration in sorted(migrations_dir.glob("*.sql")):
                sql = migration.read_text(encoding="utf-8")
                for statement in sql.split(";"):
                    stmt = statement.strip()
                    if stmt:
                        await conn.exec_driver_sql(stmt)
    else:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()


def reset_session_factory() -> None:
    global _engine, _session_factory
    _engine = None
    _session_factory = None
