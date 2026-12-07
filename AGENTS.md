# AGENTS.md

## Структура

- `api/` — контракт API на TypeSpec (`main.tsp`), из него генерируется `api/openapi.yaml`.
- `backend/` — Laravel; свои инструкции в `backend/AGENTS.md` (Laravel Boost).
- `frontend/` — Nuxt; SDK генерируется из OpenAPI в `frontend/app/api/generated/`.

## Команды

Установка, запуск, генерация, тесты и проверки: задачи mise, см. раздел «Задачи» в [README.md](README.md).
Основные: `mise run setup`, `mise run dev:backend`, `mise run dev:frontend`, `mise run generate`, `mise run test`, `mise run check`.

## Правила

- После изменений запускай `mise run check`; работа не готова, пока он не проходит.
  Узкие тесты во время работы (см. `backend/AGENTS.md`) его не заменяют.
- `api/openapi.yaml` и `frontend/app/api/generated/` не редактируй вручную: меняй `api/main.tsp` и запускай `mise run generate`.
- Коммиты оформляй по Conventional Commits: `type(scope): описание`, например `feat(api): add booking endpoint`.
- Разрешено самостоятельно создавать feature-ветки.
- Разрешено создавать коммиты после успешного прохождения `mise run check`.
- Разрешено выполнять push в feature-ветки и создавать Pull Requests.
- Запрещено выполнять push в `main`.
- Разрешено самостоятельно сливать Pull Requests, которые содержат только изменения документации (`*.md`, `docs/`), после успешного прохождения CI.
  После merge переключись на `main`, синхронизируй его с `origin/main` и удали завершённую рабочую ветку (локально и на remote).
- Pull Requests с изменениями функциональности, конфигурации или инфраструктуры сливай только с разрешения пользователя.
- Не изменяй `.github/workflows/hexlet-check.yml`.

## Agent skills

### Issue tracker

Задачи ведутся в GitHub Issues репозитория `dmitry343/ai-for-developers-project-386` (через `gh`). См. `docs/agents/issue-tracker.md`.

### Triage labels

Стандартные метки: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. См. `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` и `docs/adr/` в корне репозитория. См. `docs/agents/domain.md`.
