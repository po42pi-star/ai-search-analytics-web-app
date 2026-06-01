# ПОЛНАЯ ИНСТРУКЦИЯ ПО ЗАПУСКУ ПРОЕКТА

## Что это за проект?

Это веб-приложение с:
- **Backend** (Python + FastAPI) — отвечает за логику, поиск, чат, аналитику
- **Frontend** (Vue.js) — веб-интерфейс, который вы видите в браузере
- **База данных** (PostgreSQL) — хранит данные (пользователей, чаты, лиды)
- **RAG** (ChromaDB) — векторное хранилище для умного поиска по документам
- **OpenAI** (ProxyAPI) — генерация ответов через ИИ

---

## Что нужно установить ПЕРЕД запуском

### 1. Python 3.10+
Проверьте: `python --version`
Скачайте: https://www.python.org/downloads/

### 2. Node.js 18+
Проверьте: `node --version`
Скачайте: https://nodejs.org/

### 3. Docker Desktop
Проверьте: `docker --version`
Скачайте: https://www.docker.com/products/docker-desktop/

### 4. Виртуальное окружение (venv)
Создаётся автоматически, если нет:
```powershell
python -m venv .venv
```

---

## ПОШАГОВЫЙ ЗАПУСК

### ШАГ 0: Настройка окружения (.env)

```powershell
# Если нет файла .env — создайте из примера
copy .env.example .env
```

**Внесите ключи в .env:**

---

### ШАГ 1: Установка Python зависимостей

```powershell
# Активируйте виртуальное окружение
.venv\Scripts\Activate.ps1

# Установите зависимости
pip install -e ".[dev]"
```

**Что это делает:**
- Устанавливает все Python библиотеки из `pyproject.toml`
- Библиотеки устанавливаются в `.venv` (изолировано от системы)

**Если ошибка с chroma-hnswlib:**
```powershell
# Установите Visual C++ Build Tools
# https://visualstudio.microsoft.com/visual-cpp-build-tools/

# Или попробуйте готовый wheel:
pip install chromadb==0.4.24
pip install -e ".[dev]" --no-deps
```

---

### ШАГ 2: Запуск базы данных (PostgreSQL)

```powershell
# venv НЕ нужен для Docker
docker compose up -d

# Проверьте, что работает
docker compose ps
```

**Что это делает:**
- Запускает PostgreSQL в Docker-контейнере
- База данных доступна по адресу: `localhost:5432`
- Данные сохраняются в Docker volume (не пропадут после перезапуска)

**Если ошибка "port 5432 is already allocated":**
```powershell
# Найдите процесс на порту
netstat -ano | findstr :5432

# Убейте процесс (замените PID на ваш)
taskkill /PID 12345 /F

# Или измените порт в docker-compose.yml на 5433
```

**Если Docker не запускается:**
- Откройте Docker Desktop (значок в трее)
- Дождитесь зелёной иконки

---

### ШАГ 3: Создание таблиц в базе данных (миграции)

**venv НЕ нужен** — миграции выполняются внутри Docker-контейнера PostgreSQL.

```powershell
# Скопируйте файлы миграций в контейнер и примените
docker compose cp migrations/001_initial.sql postgres:/tmp/001_initial.sql
docker compose cp migrations/002_analytics.sql postgres:/tmp/002_analytics.sql
docker compose cp migrations/003_chat.sql postgres:/tmp/003_chat.sql

# Примените миграции
docker compose exec -T postgres psql -U nevatom -d lead_search -f /tmp/001_initial.sql
docker compose exec -T postgres psql -U nevatom -d lead_search -f /tmp/002_analytics.sql
docker compose exec -T postgres psql -U nevatom -d lead_search -f /tmp/003_chat.sql

# Проверьте, что таблицы созданы
docker compose exec -T postgres psql -U nevatom -d lead_search -c "\dt"
```

**Что это делает:**
- Выполняет SQL-скрипты из папки `migrations/`
- Создаёт таблицы: `leads`, `search_logs`, `chat_sessions` и т.д.
- Без этого Backend не сможет работать с базой

**Что такое миграции?**
- Это версии базы данных
- Каждый раз, когда вы добавляете новую таблицу — создаётся новый SQL-файл
- При первом запуске нужно выполнить все миграции

---

### ШАГ 4: Запуск Backend

```powershell
# В том же терминале (где активирован venv)
uvicorn main:app --host 0.0.0.0 --port 8000
```

**Что это делает:**
- Запускает FastAPI сервер
- API доступен по адресу: `http://localhost:8000`
- Swagger документация: `http://localhost:8000/docs`

**Не закрывайте этот терминал!** Backend должен работать постоянно.

**Если ошибка "No module named 'uvicorn'":**
```powershell
pip install uvicorn
```

---

### ШАГ 5: Индексация RAG (один раз при первом запуске)

**Откройте НОВЫЙ терминал** (не закрывая Backend):

```powershell
# Активируйте venv
.venv\Scripts\Activate.ps1

# Запросите индексацию всех документов из rag_docs/
curl -X POST http://localhost:8000/rag/ingest -H "Content-Type: application/json" -d "{\"path\":\"\",\"force_rebuild\":true}"
```

**Что это делает:**
- Читает все Markdown-файлы из папки `rag_docs/`
- Разбивает их на части (чанки)
- Создаёт векторные эмбеддинги через OpenAI API
- Сохраняет в ChromaDB (в папку `data/chroma/`)

**Первый запуск занимает 2-5 минут.** После этого поиск работает.

**Если ошибка "OPENAI_API_KEY not set":**
- Проверьте файл `.env`
- Ключ должен быть указан

**Если ошибка "Connection refused":**
- Backend не запущен (вернитесь к Шагу 4)

---

### ШАГ 6: Установка Frontend зависимостей

**Откройте ЕЩЁ ОДИН НОВЫЙ терминал:**

```powershell
# Перейдите в папку frontend
cd frontend

# Установите npm зависимости
npm install
```

**Что это делает:**
- Устанавливает все библиотеки из `package.json`
- Библиотеки сохраняются в `node_modules/`

---

### ШАГ 7: Запуск Frontend

```powershell
# Запустите сервер разработки
npm run dev
```

**Что это делает:**
- Запускает Vite-сервер
- Frontend доступен по адресу: `http://localhost:5173`

**Не закрывайте этот терминал!** Frontend должен работать постоянно.

---

## ИТОГОВАЯ СТРУКТУРА

После запуска у вас работают:

| Сервис | Адрес | Терминал |
|--------|-------|----------|
| PostgreSQL | localhost:5432 | Docker (фоновый) |
| Backend API | localhost:8000 | Терминал 1 |
| Swagger | localhost:8000/docs | Браузер |
| Frontend | localhost:5173 | Терминал 2 |

**Всего нужно:**
- 1 Docker-контейнер (PostgreSQL)
- 2 терминала (Backend + Frontend)
- 1 раз запустить индексацию RAG

**venv нужен для:**
- ✅ Python зависимостей (pip install)
- ✅ Backend (uvicorn)
- ✅ Индексация RAG (curl)

**venv НЕ нужен для:**
- ❌ PostgreSQL (Docker)
- ❌ Миграции БД (psql внутри Docker)
- ❌ Frontend (npm)

---

## ТЕСТИРОВАНИЕ РАБОТЫ

### Проверка Backend API:
```powershell
curl http://localhost:8000/docs
```

### Проверка поиска:
```powershell
curl -X POST http://localhost:8000/rag/search -H "Content-Type: application/json" -d "{\"query\":\"Как настроить фильтры?\",\"user_role\":\"rop\"}"
```

### Проверка чата:
```powershell
curl -X POST http://localhost:8000/chat/chat -H "Content-Type: application/json" -d "{\"query\":\"Привет\",\"user_role\":\"rop\",\"session_id\":\"test\"}"
```

---

## ОСТАНОВКА ПРОЕКТА

### Остановить Backend:
- Нажмите `Ctrl + C` в терминале

### Остановить Frontend:
- Нажмите `Ctrl + C` в терминале

### Остановить PostgreSQL:
```powershell
docker compose down
```

---

## ЧАСТЫЕ ПРОБЛЕМЫ

### 1. Ошибка: "port is already allocated"
```powershell
# Найдите процесс на порту
netstat -ano | findstr :5432

# Убейте процесс
taskkill /PID <PID> /F
```

### 2. Ошибка: "Node.js not found"
```powershell
# Установите Node.js
# https://nodejs.org/

# Или через winget
winget install OpenJS.NodeJS.LTS
```

### 3. Ошибка: "chroma-hnswlib build failed"
```powershell
# Установите Visual C++ Build Tools
# https://visualstudio.microsoft.com/visual-cpp-build-tools/

# Или используйте готовую версию
pip install chromadb==0.4.24
pip install -e ".[dev]" --no-deps
```

### 4. Ошибка: "Docker daemon not running"
- Откройте Docker Desktop
- Дождитесь зелёной иконки в трее

### 5. Ошибка: "OPENAI_API_KEY not set"
- Откройте файл `.env`
- Укажите ваш ключ: `OPENAI_API_KEY=sk-...`

### 6. Ошибка: "Permission denied" при запуске скриптов
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

---

## ВОПРОС-ОТВЕТ

### Q: Зачем нужно виртуальное окружение (venv)?
**A:** Чтобы изолировать зависимости проекта от системных. Без venv пакеты устанавливаются глобально и могут конфликтовать.

### Q: Зачем нужен Docker для PostgreSQL?
**A:** Чтобы не устанавливать PostgreSQL отдельно на компьютер. Docker запускает базу в контейнере, который можно удалить без следов.

### Q: Почему миграции нужно запускать вручную?
**A:** Это особенность проекта. В идеале миграции должны запускаться автоматически при старте Backend'а.

### Q: Что такое RAG?
**A:** Retrieval-Augmented Generation — технология, которая ищет информацию в документах и использует её для генерации ответов через ИИ.

### Q: Зачем нужна индексация RAG?
**A:** Чтобы создать векторное хранилище документов. Без индексации поиск не работает.

### Q: Нужно ли запускать индексацию каждый раз?
**A:** Нет, только один раз при первом запуске или если изменились документы в `rag_docs/`.

### Q: Можно ли запустить всё в одном терминале?
**A:** Теоретически можно, но неудобно. Лучше использовать отдельные терминалы для Backend и Frontend.

### Q: Как запускать на сервере?
**A:**
1. Установите Docker, Python, Node.js
2. Клонируйте репозиторий
3. Создайте `.env` с вашими настройками
4. Выполните шаги 1-7 (или используйте `docker compose -f docker-compose.prod.yml up -d`)

---

## КРАТКАЯ ШПАРГАЛКА

```powershell
# Первое выполнение (всё сразу):
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
docker compose up -d
docker compose exec -T postgres psql -U nevatom -d lead_search -f /migrations/001_initial.sql
docker compose exec -T postgres psql -U nevatom -d lead_search -f /migrations/002_analytics.sql
docker compose exec -T postgres psql -U nevatom -d lead_search -f /migrations/003_chat.sql
uvicorn main:app --reload  # Терминал 1

# Новый терминал:
.venv\Scripts\Activate.ps1
curl -X POST http://localhost:8000/rag/ingest -H "Content-Type: application/json" -d "{\"path\":\"\",\"force_rebuild\":true}"

# Новый терминал:
cd frontend
npm install
npm run dev
```

---

**Всё!**
