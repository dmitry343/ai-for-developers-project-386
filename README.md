# Календарь звонков


[![hexlet-check](https://github.com/dmitry343/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/dmitry343/ai-for-developers-project-386/actions)

Разработайте совместно с ИИ сервис для бронирования календаря

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Сценарий использования

### Владелец

1. Создаёт тип встречи, указывая название, описание и длительность.
2. Просматривает список созданных типов встреч.
3. Просматривает список предстоящих забронированных встреч всех типов.

### Гость

1. Открывает каталог доступных типов встреч.
2. Выбирает подходящий тип встречи.
3. Выбирает дату в пределах ближайших 14 календарных дней.
4. Выбирает свободное время и подтверждает бронирование.
5. Встреча появляется в списке предстоящих встреч владельца, а занятое время
   становится недоступным для других бронирований.

## Ограничения

- В приложении предусмотрен один владелец календаря.
- Длительность слота соответствует длительности типа встречи.
- Пересечение встреч запрещено, включая одновременные запросы.
- Следующая встреча может начинаться сразу после окончания предыдущей.
- Регистрация, авторизация и интеграции с внешними календарями
  не предусмотрены.

## Технические требования

- Описание API-контракта с помощью TypeSpec.
- Генерация OpenAPI-спецификации из контракта.
- Генерация клиентского SDK для фронтенда из OpenAPI.
- Сборка и запуск приложения в Docker-контейнере.

## Стек

- Backend: Laravel 13.17
- Frontend: Nuxt 4.7.1, Nuxt UI 4.13.1 (см. [ADR-0003](docs/adr/0003-nuxt-ui-for-frontend.md))
- Database: SQLite (см. [ADR-0002](docs/adr/0002-sqlite-everywhere-db-enforced-no-overlap.md))

## Установка

Окружение описано в [`mise.toml`](mise.toml): версии инструментов, задачи и фоновые процессы.
Нужен [mise](https://mise.jdx.dev) не ниже 2026.12.3.

```bash
git clone https://github.com/dmitry343/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust          # разрешить mise читать mise.toml этого репозитория
mise install        # Node.js, npm, pitchfork, vacuum и hk точных версий из mise.toml и mise.lock
mise run setup      # проверка PHP и Composer, composer setup, npm ci в api/ и frontend/, Chromium для e2e
mise run hooks:install   # Git-хук pre-push (см. «Git-хуки»)
```

`composer run setup` внутри `mise run setup` создаёт `backend/.env` из `.env.example`, если его нет,
генерирует `APP_KEY`, только если он пуст, выполняет миграции и добавляет демо-Типы встреч (см. ниже).
Повторный запуск безопасен: существующие `.env` и `APP_KEY` не перезаписываются.

### Версии инструментов

| Инструмент | Версия | Кто устанавливает |
|---|---|---|
| Node.js | 24.14.0 | mise (`[tools]`, контрольные суммы в `mise.lock`) |
| npm | 11.9.0 | mise |
| pitchfork | 2.37.0 | mise, нужен для `mise daemons` |
| vacuum | 0.43.0 | mise, линтер OpenAPI |
| hk | 2.15.0 | mise, Git-хуки из `hk.pkl` |
| PHP | 8.5.12 | macOS: Herd Lite; CI: setup-php |
| Composer | 2.11.3 | macOS: Herd Lite; CI: setup-php |

PHP и Composer mise не устанавливает: плагин mise для PHP собирает его из исходников и требует Xcode CLT
и десятка библиотек из Homebrew. Проверенные версии записаны в `[vars]` файла `mise.toml`,
их сверяет `mise run check:env` (он же первый шаг `mise run setup`).

Установка на macOS через [Herd Lite](https://herd.laravel.com) (ставит PHP и Composer в `~/.config/herd-lite/bin`):

```bash
/bin/bash -c "$(curl -fsSL https://php.new/install/mac/8.5)"
composer self-update 2.11.3
```

Установщик Herd Lite берёт последнюю патч-версию PHP 8.5; выбрать конкретный патч он не позволяет.
Composer переключается на точную версию командой `composer self-update <версия>`.

setup-php в CI отказывается ставить Composer с известной уязвимостью (GitHub Security Advisory).
В этом случае закреплённая версия поднимается до исправленной, ограничение не обходится.
Список уведомлений: <https://github.com/composer/composer/security/advisories>.

### Политика обновления PHP и Composer

- В `[vars]` хранятся версии, с которыми проект проверен: на них проходит `mise run check`.
- `mise run check:env` падает, если не совпадают мажорная или минорная версия, и предупреждает,
  если отличается только патч-версия.
- Патч-версии (PHP 8.5.x, Composer 2.11.x) обновляем: в них исправления ошибок и уязвимостей.
  Порядок: обновить локально, выполнить `mise run check`, записать новую версию в `[vars]`
  в том же коммите (`chore(env): bump PHP to 8.5.13`).
- Минорные и мажорные версии (PHP 8.6, Composer 2.12 и новее) обновляются отдельным изменением:
  вместе с `[vars]` проверяются `php` в `backend/composer.json` и `php-version` в `backend/mago.toml`.

### Задачи

```bash
mise tasks ls           # список задач
mise run setup          # установить зависимости
mise run dev:backend    # Laravel на http://localhost:8000 (php artisan serve)
mise run dev:frontend   # Nuxt на http://localhost:3000 (npm run dev)
mise run generate       # TypeSpec → OpenAPI → SDK (npm run api:generate)
mise run lint           # composer lint и npm run lint
mise run test           # composer test
mise run test:e2e       # e2e-тесты (Playwright, Chromium) против настоящего backend, см. «e2e-стек»
mise run build          # npm run build: статическая сборка SPA (nuxt generate) в frontend/.output/public
mise run check          # check:env, затем check:api, composer check, npm run check и test:e2e
mise run check:api      # только контракт API
mise run hooks:install  # установить Git-хуки из hk.pkl
```

### Git-хуки

Хуки описаны в [`hk.pkl`](hk.pkl) и запускаются [hk](https://hk.jdx.dev). Единственный хук, `pre-push`,
выполняет `mise run check`: те же проверки, что и вручную, без собственного списка команд.
Если проверка падает, push отменяется.

```bash
mise run hooks:install   # hk install --mise: хук запускает hk через mise с версиями из mise.toml
```

- Хук только проверяет и никогда не меняет файлы (`fix = false`). Исправления запускаются вручную:
  `composer format` в `backend/`, `npm run format` в `frontend/`, `mise run generate` для SDK.
- Установка затрагивает только этот репозиторий: на Git 2.54+ hk пишет хук в локальный `.git/config`
  (`hook.hk-pre-push.*`), глобальные настройки Git не меняются.
- Пропустить хук в исключительном случае: `HK=0 git push` или `git push --no-verify`.
  Не используйте это, чтобы обойти упавшую проверку.
- Удалить хуки: `mise exec -- hk uninstall`.

### CI (GitHub Actions)

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) запускается на каждый push и pull request
на `ubuntu-24.04` и выполняет те же команды, что и локально:

1. [mise-action](https://github.com/jdx/mise-action) ставит mise 2026.12.3 и инструменты из `mise.toml`
   строго по `mise.lock` (`MISE_LOCKED=1`).
2. [setup-php](https://github.com/shivammathur/setup-php) ставит PHP и Composer по версиям из `[vars]`
   `mise.toml`. PHP задаётся как `major.minor` (setup-php не умеет ставить конкретный патч и берёт
   последний), Composer — точной версией. Отличие патч-версии PHP `mise run check:env` показывает
   предупреждением; это сигнал обновить `[vars]` по политике выше.
3. `mise run setup`, `mise run check`, `mise run build` (сборка Nuxt).
   В CI `mise run setup` ставит Chromium вместе с системными библиотеками (`playwright install --with-deps`, через sudo),
   а e2e-тесты внутри `mise run check` собирают Nuxt сами, поэтому в CI он собирается дважды.

Список проверок в workflow не дублируется: он есть только в задаче `check` файла `mise.toml`.
Сторонние actions закреплены по полному SHA коммита с версией в комментарии, токен workflow
только на чтение (`contents: read`). Файл `hexlet-check.yml` — отдельная проверка Хекслета, его не изменяем.

### Разработка: SPA и прокси `/api`

Фронтенд — SPA (`ssr: false`, [ADR-0004](docs/adr/0004-spa-frontend-single-frankenphp-process.md)):
браузер обращается к API по относительному пути `/api` того же origin, CORS и адреса backend в настройках нет.
В разработке `nuxt dev` (http://localhost:3000) проксирует `/api/**` на Laravel (`http://localhost:8000`),
поэтому для работы с данными нужны оба процесса: `mise run dev:backend` и `mise run dev:frontend`
(или `mise daemons start`). В Docker-образе `/api/*` и `/up` отдаёт Laravel, а SPA — тот же веб-сервер.

### Демо-Типы встреч

Сидер `DemoMeetingTypesSeeder` добавляет Типы встреч «Знакомство» (`intro`, 30 минут) и «Консультация»
(`consultation`, 60 минут). Он идемпотентен: Тип встречи с таким идентификатором не дублируется и не
перезаписывается. Его вызывают `mise run setup`, `php artisan e2e:prepare` и (позже) entrypoint Docker-образа;
вручную: `php artisan db:seed --class=DemoMeetingTypesSeeder` в `backend/`. Pest-тесты создают свои данные сами.

### Правила расписания

Свободные слоты считает только сервер по правилам из `backend/config/calendar.php`. Значения по умолчанию
работают без настройки; переопределяются переменными окружения (в `backend/.env` или окружении процесса):

| Переменная | По умолчанию | Значение |
|---|---|---|
| `CALENDAR_TIMEZONE` | `Europe/Moscow` | Часовой пояс Владельца, IANA-имя |
| `CALENDAR_WORKING_DAYS` | `1,2,3,4,5` | рабочие дни: номера ISO через запятую, 1 — понедельник … 7 — воскресенье |
| `CALENDAR_WORKDAY_START` | `09:00` | начало рабочего дня, `HH:MM` |
| `CALENDAR_WORKDAY_END` | `18:00` | конец рабочего дня, `HH:MM`, позже начала в те же сутки |
| `CALENDAR_START_STEP_MINUTES` | `30` | Шаг начала в минутах, целое > 0; сетка отсчитывается от начала рабочего дня |

Окно бронирования — 14 календарных дней (сегодня и ещё 13) в Часовом поясе Владельца, не настраивается.
Часы одинаковы во все рабочие дни, без перерывов и праздников; при переходе на летнее и зимнее время
Рабочее время остаётся тем же по местным часам. Некорректное значение (неизвестный пояс, неверный список
дней или формат времени, начало не раньше конца, шаг ≤ 0 или не целый) не даёт приложению запуститься:
любая команда `php artisan` и любой запрос завершаются ошибкой `Invalid calendar configuration: …` с именем
переменной. Смена правил не затрагивает уже существующие Встречи. После изменения переменных при
закешированной конфигурации (`php artisan optimize`) кеш нужно пересобрать.

### Фоновые процессы

Laravel и Nuxt можно запустить в фоне через [pitchfork](https://pitchfork.jdx.dev), встроенный в mise
(экспериментальная функция, включена в `mise.toml`):

```bash
mise daemons start      # запустить backend и frontend, дождаться готовности
mise daemons status     # состояние и PID
mise daemons logs backend
mise daemons restart backend
mise daemons stop       # остановить оба
```

## API-контракт: TypeSpec → OpenAPI → TypeScript SDK

Контракт API описан в [`api/main.tsp`](api/main.tsp) и является единственным источником правды.
Из него генерируются [`api/openapi.yaml`](api/openapi.yaml) и клиент для Nuxt в
`frontend/app/api/generated/`. Сгенерированные файлы не редактируются вручную.

```bash
npm ci --prefix api        # зависимости TypeSpec (версии зафиксированы)
npm ci --prefix frontend   # зависимости Nuxt и @hey-api/openapi-ts
npm run api:generate --prefix frontend   # TypeSpec → api/openapi.yaml → frontend/app/api/generated
```

По отдельности: `npm run build --prefix api` (только OpenAPI) и `npm run api:sdk --prefix frontend` (только SDK).

SDK генерируется [Hey API](https://heyapi.dev) с клиентом `@hey-api/client-ofetch`. Страницы получают данные
только через функции SDK, без ручных `fetch` и рукописных типов ответа; вызов оборачивается в `useLazyAsyncData`,
чтобы показать скелетоны и ошибку:

```ts
const { data, status, refresh } = useLazyAsyncData(
  'meeting-types',
  async () => (await listMeetingTypes({ throwOnError: true })).data.items,
)
```

Сервер в контракте — `/` (тот же origin), поэтому SDK запрашивает относительные пути вида `/api/meeting-types`.

Контракт растёт по вертикалям: в TypeSpec есть только реализованные операции. Ошибки под `/api` всегда JSON
`Error` `{code, message, errors?}` независимо от `Accept`: неизвестный путь — 404 `not_found`, неподдерживаемый
метод — 405 `method_not_allowed` с заголовком `Allow`, прочее — 500 `internal_error` без деталей (они только в логе).
Каждый запрос и ответ Pest Feature-тестов проверяется по `api/openapi.yaml` через
[Gesso](https://github.com/studio-design/gesso) 2.11.1 ([ADR-0006](docs/adr/0006-gesso-openapi-validation-in-pest.md),
настройки в [`backend/gesso.php`](backend/gesso.php)).

### Проверка контракта

`mise run check:api` (входит в `mise run check`) выполняет по порядку:

1. `tsp format --check`: форматирование TypeSpec.
2. [`scripts/check-api-generated.sh`](scripts/check-api-generated.sh): заново генерирует OpenAPI и SDK
   из `api/main.tsp` во временную папку и сравнивает с файлами в репозитории. Находит изменённые,
   удалённые и лишние сгенерированные файлы. Рабочие файлы не изменяет, git не требует,
   при расхождении завершается с кодом 1 и показывает diff.
3. [vacuum](https://quobix.com/vacuum/) `lint` для `api/openapi.yaml` с набором правил `recommended`;
   любая находка, вплоть до `hint`, завершает проверку с ошибкой.

Замечания vacuum исправляются в `api/main.tsp` (описания, `@example`, `@opExample`), а не в `openapi.yaml`.
Общие ответы-ошибки — шаблоны с действием операции (`CommonErrors<"listing free slots">`,
`MeetingTypeNotFoundResponse<…>`): так у каждого ответа своё описание и правило `description-duplication`
не срабатывает.
Если проверка сообщает об устаревших файлах, выполните `mise run generate` и закоммитьте результат.

## Проверки качества frontend

Версии инструментов зафиксированы в `frontend/package.json` и `frontend/package-lock.json`:

- [Oxlint](https://oxc.rs/docs/guide/usage/linter.html): линтер TypeScript и `<script>`-блоков Vue
  ([`frontend/.oxlintrc.json`](frontend/.oxlintrc.json)); шаблоны `<template>` Oxlint не проверяет;
- [oxfmt](https://oxc.rs/docs/guide/usage/formatter.html): форматтер TS, Vue, JSON и Markdown
  ([`frontend/.oxfmtrc.json`](frontend/.oxfmtrc.json));
- `nuxt typecheck` (vue-tsc): проверка типов TS и Vue, включая сгенерированный SDK;
  `tsc -p tsconfig.e2e.json` проверяет e2e-тесты и `playwright.config.ts`, которые Nuxt не покрывает;
- [Playwright](https://playwright.dev): e2e-тесты в `e2e/`, только Chromium
  ([ADR-0001](docs/adr/0001-playwright-e2e-for-frontend.md)), против настоящего backend (см. «e2e-стек»).

Сгенерированный SDK (`app/api/generated/`), `.nuxt/`, `.output/` и `node_modules/` исключены из линтинга и
форматирования, но не из проверки типов.

Команды выполняются из папки `frontend/`:

```bash
npm run check          # всё сразу: lint, format:check, typecheck
npm run lint           # oxlint, предупреждения тоже завершают проверку с ошибкой
npm run format:check   # oxfmt без изменений файлов
npm run format         # исправить форматирование
npm run typecheck      # nuxt typecheck и типы e2e-тестов
npm run test:e2e       # e2e-тесты Playwright (в check не входят, их запускает mise run check)
```

## e2e-стек

`mise run test:e2e` (входит в `mise run check`) поднимает через `webServer` Playwright локальный стек
([ADR-0005](docs/adr/0005-e2e-local-stack-in-check-docker-in-ci.md)):

1. Laravel: `php artisan e2e:prepare && php artisan serve --host=127.0.0.1 --port=8100 --no-reload` в `backend/`
   с `APP_ENV=e2e` и `DB_DATABASE=<абсолютный путь>/backend/database/e2e.sqlite` в окружении процесса.
   `e2e:prepare` пересоздаёт этот файл (миграции и демо-Типы встреч) и отказывается работать при другом
   `APP_ENV`, другом драйвере или другом файле БД, поэтому база разработки не сбрасывается. Файл в `.gitignore`.
2. SPA: `npm run build` (`nuxt generate`) и [`frontend/scripts/e2e-server.mjs`](frontend/scripts/e2e-server.mjs)
   на порту 3100 — Node-скрипт без зависимостей с правилами Caddyfile образа: `/api/*` и `/up` проксируются
   в Laravel, существующий файл сборки отдаётся как есть, любой другой путь получает `index.html`.

Тесты идут в одном воркере (`workers: 1`) в поясе `Europe/Moscow`; порты 8100 и 3100 должны быть свободны.
Стек можно поднять вручную, например, чтобы проверить API через `curl`:

```bash
cd backend && APP_ENV=e2e DB_DATABASE="$PWD/database/e2e.sqlite" \
  sh -c 'php artisan e2e:prepare && php artisan serve --host=127.0.0.1 --port=8100 --no-reload'
cd frontend && npm run build && node scripts/e2e-server.mjs   # http://localhost:3100
```

## Проверки качества backend

PHP-инструменты ставятся через Composer, версии зафиксированы в `backend/composer.lock`:

- [Pint](https://laravel.com/docs/pint): единственный форматтер PHP, пресет `laravel` ([`backend/pint.json`](backend/pint.json));
- [Mago](https://mago.carthage.software): линтер и статический анализатор ([`backend/mago.toml`](backend/mago.toml)); форматтер Mago не используется;
- [Pest](https://pestphp.com): тесты.

Команды выполняются из папки `backend/`:

```bash
composer check          # всё сразу: format:check, lint, analyze, test
composer format:check   # Pint без изменений файлов
composer format         # исправить форматирование
composer lint           # mago lint
composer analyze        # mago analyze
composer test           # Pest
```

Любая находка Mago, включая уровни `note` и `help`, завершает проверку с ошибкой.

## Использование

<!-- Добавьте примеры запуска и запись asciinema — именно это смотрит работодатель -->

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
