# Исследование: требования к Docker-образу со стороны проверки Хекслета

Задача: [#8](https://github.com/dmitry343/ai-for-developers-project-386/issues/8) (родительская карта #6, блокирует #22).
Дата: 2026-12-07. Документ фиксирует факты и варианты; решение не принимается.

## Кратко

- Проверка Хекслета собирает **один** образ из `Dockerfile` в **корне репозитория** (контекст сборки — весь репозиторий)
  и запускает **один** контейнер с единственной переменной окружения `PORT=8080`.
- Контейнер считается готовым, когда `GET /` на `localhost:8080` отвечает успешно; ответ `404` делает его `unhealthy`, и проверка падает.
- Никакая база данных проверкой не предоставляется, `DATABASE_URL`/`DB_*`/`APP_KEY` не передаются: образ должен стартовать сам.
- Затем в отдельном контейнере Хекслета запускаются Playwright-тесты (сейчас — один smoke-тест «приложение открывается»).
- В нашем репозитории тесты пока **не запускаются**: action пишет `Tests will run during review step` и завершается успешно.

## 1. Что требует Хекслет (факты из первоисточников)

### 1.1. Workflow и action

`.github/workflows/hexlet-check.yml` (не изменяем) на каждый push в любую ветку и тег вызывает
`hexlet/project-action@release` с секретом `HEXLET_ID`. Других настроек нет.

Исходники action: <https://github.com/hexlet/project-action> (ветка `release`, проверено на коммите `4b74ea0`, 2026-12-07).
Ключевая логика в `src/index.js`:

1. Запрашивает у API Хекслета данные участника проекта
   (`https://hexlet.io/api/user_project_github_workflow/project_members/<id>.json`, `src/routes.js`).
   Если в ответе `tests_on` ложно, пишет предупреждение `Tests will run during review step` и **выходит без проверки**.
2. `prepareProject()`: скачивает образ проекта `hexletprojects/<image_name>:latest`, копирует из него `/project`
   в `/var/tmp/source`, кладёт **весь репозиторий студента** в `/var/tmp/source/code` и собирает образ стенда (`docker build`).
3. `check()`: выполняет `docker compose -f docker-compose.yml run --rm app make setup`,
   затем `docker compose -f docker-compose.yml run --rm test`. **Вердикт — код выхода сервиса `test`**.
   При падении печатает `docker compose logs --tail 200`.
4. Post-шаг загружает файлы из `/project/tmp/artifacts/*/**` как артефакт `test-results` (README action).

`docker-compose.yml`, `Makefile` и тесты принадлежат образу Хекслета, а не нашему репозиторию:
наши файлы с такими именами в корне на проверку не влияют (код лежит в подпапке `code/`).
Сам образ стенда и его compose-файл публично не опубликованы: имя `image_name` приходит из закрытого API,
а на Docker Hub (`hub.docker.com/u/hexletprojects`) анонимно его найти не удалось.

### 1.2. Что делает стенд (по публичным логам запусков)

Логи GitHub Actions других студентов этого же проекта (`*/ai-for-developers-project-386`) публичны и показывают команды стенда.
Это наблюдение, а не документация: стенд Хекслета может меняться.

Успешный запуск (DolganoffVLD/ai-for-developers-project-386, run 47812446428, 2026-12-07):

```text
docker compose -f docker-compose.yml run --rm app make setup
  docker build -t calendar-slot-code:local -f code/Dockerfile code
docker compose -f docker-compose.yml run --rm test
  Container source-app-1 Waiting / Healthy
  npm test → playwright test
  ✓ [chromium] › __tests__/00-smoke.spec.ts › smoke: application opens
```

Падение на запуске приложения (kitXIII/ai-for-developers-project-386, run 46167790725):

```text
app-1 | docker run --rm --name calendar-slot-code --network container:$HOSTNAME -e PORT=8080 calendar-slot-code:local
app-1 | index: DATABASE_URL is not set — refusing to start without a database. ...
```

Падение healthcheck (SadyrbayevAsset/ai-for-developers-project-386, run 45353521087): приложение получало
`GET /` с `host: localhost:8080` примерно раз в 2 секунды, отвечало `404`, итог —
`dependency failed to start: container source-app-1 is unhealthy`.

Падение сборки (coffeeplanter/ai-for-developers-project-386, run 47644968454):
`ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory`.

Образ стенда (сервисы `app` и `test`): `node:26-slim`, `bash make docker.io wget curl`, Playwright
`chromium-headless-shell`. Наш образ собирается и запускается через Docker внутри контейнера `app`.

### 1.3. Требования, которые из этого следуют

| Требование | Источник |
|---|---|
| `Dockerfile` в корне репозитория; контекст сборки — корень репозитория (`.dockerignore` тоже в корне) | `docker build ... -f code/Dockerfile code`; action копирует весь checkout в `code/` |
| Образ собирается обычным `docker build` без `--build-arg`, `--target`, секретов | та же команда |
| Один контейнер: `docker run` одного образа, без нашего compose и без сайдкаров | `docker run --rm --name calendar-slot-code ...` |
| Приложение слушает порт из `PORT` (передаётся `8080`) | `-e PORT=8080` |
| Сеть общая с контейнером `app` (`--network container:$HOSTNAME`): достаточно слушать `0.0.0.0` или `127.0.0.1` порта 8080, публикация портов (`-p`) не используется | та же команда |
| `GET /` на `localhost:8080` должен вернуть успешный ответ, пока healthcheck не сдался (в примере видно не меньше ~2 минут опроса; лог обрезан до 200 строк) | лог SadyrbayevAsset |
| Других переменных нет: БД, `APP_KEY`, адрес API и прочее образ должен иметь по умолчанию | лог kitXIII |
| Внешней БД (PostgreSQL) стенд не поднимает | нет такого сервиса в логах; `DATABASE_URL` не передан |
| Тесты — Playwright (Chromium) из образа Хекслета; сейчас один smoke-тест, при ревью набор может расшириться | лог DolganoffVLD |
| Пока `tests_on` ложно, проверка в нашем репозитории ничего не собирает | лог run 47449366566 нашего репозитория |

Не установлено: точный URL, который открывает smoke-тест (вероятно `http://localhost:8080/`, но исходник теста закрыт),
параметры healthcheck (интервал, число попыток, допустимые коды ответа), архитектура раннера (`ubuntu-latest`, x86_64).

### 1.4. Страницы из задачи

- <https://ru.hexlet.io/programs/ai-for-developers>: для этапа «Календарь звонков» указано «Образ, контейнер и выкладка
  через MCP хостинга» (инструмент Docker). Порт, переменные и БД не указаны.
- <https://files.hexlet.app/a/2ipc5m>: альбом «ai development calendar slot project ru» из 8 скриншотов интерфейса
  (выбор типа встречи, календарь, слоты, подтверждение). Технических требований к Docker нет.
- Эталонный репозиторий с похожим именем `fey/ai-for-developers-test-project-386` (Node.js) использует один образ,
  `EXPOSE 8080`, `PORT` по умолчанию `8080` и деплой на Render. Это пример, а не требование.

## 2. Что важно для нашего стека (официальная документация)

Текущее состояние репозитория: Laravel 13 в `backend/` (dev-сервер `php artisan serve` на 8000, SQLite по умолчанию в
`backend/.env.example`, health-маршрут `/up`), Nuxt 4 в `frontend/` (SSR, dev на 3000, адрес API в
`runtimeConfig.public.apiBase`, переопределяется `NUXT_PUBLIC_API_BASE`, по умолчанию `http://localhost:8000`).
В README в стеке указан PostgreSQL. `backend/.env` в `.gitignore`, в контекст сборки не попадёт.

### Laravel

- Требования: PHP ≥ 8.3 и расширения ctype, curl, dom, fileinfo, filter, hash, mbstring, openssl, pcre, pdo, session,
  tokenizer, xml; плюс драйвер БД (`pdo_sqlite` или `pdo_pgsql`). <https://laravel.com/docs/13.x/deployment#server-requirements>
- Веб-сервер должен отдавать всё через `public/index.php`; документация приводит Nginx + PHP-FPM и FrankenPHP
  (`frankenphp php-server -r public/`). <https://laravel.com/docs/13.x/deployment#server-configuration>
- `storage` и `bootstrap/cache` должны быть доступны на запись. Там же.
- В продакшене рекомендуется `php artisan optimize` (кеш конфигурации, маршрутов, событий, представлений);
  после `config:cache` файл `.env` не читается. <https://laravel.com/docs/13.x/deployment#optimization>
- `APP_DEBUG` в продакшене должен быть `false`. <https://laravel.com/docs/13.x/deployment#debug-mode>
- Health-маршрут `/up` отдаёт 200, если приложение загрузилось. <https://laravel.com/docs/13.x/deployment#the-health-route>
- Миграции в продакшене без вопроса: `php artisan migrate --force`; `--isolated` берёт атомарную блокировку через кеш.
  <https://laravel.com/docs/13.x/migrations#running-migrations>
- SQLite: путь к файлу в `DB_DATABASE` (абсолютный), по умолчанию `database/database.sqlite`; PostgreSQL ≥ 10;
  подключение можно задать одной строкой `DB_URL`. <https://laravel.com/docs/13.x/database#configuration>

### Nuxt

- `nuxt build` по умолчанию даёт Node-сервер `.output/server/index.mjs`, запуск `NODE_ENV=production node .output/server/index.mjs`;
  порт берётся из `NITRO_PORT` или `PORT` (по умолчанию 3000), хост из `NITRO_HOST` или `HOST` (по умолчанию `0.0.0.0`).
  <https://nuxt.com/docs/4.x/getting-started/deployment>
- `nuxt generate` даёт статические файлы (SSG); `ssr: false` — SPA с `index.html`; статику может раздавать любой веб-сервер. Там же.
- `runtimeConfig` переопределяется переменными `NUXT_*` **во время работы** собранного сервера; `.env` в продакшене не читается.
  Для статической сборки значения фиксируются при сборке. <https://nuxt.com/docs/4.x/guide/going-further/runtime-config>
- `routeRules` с `proxy` проксирует пути (например `/api/**`) на другой адрес из Nuxt-сервера.
  <https://nuxt.com/docs/4.x/guide/concepts/rendering#route-rules>

### Docker

- Рекомендация: один сервис на контейнер; если процессов несколько, допустимы скрипт-обёртка с `wait -n`
  или менеджер процессов (supervisord); `--init` помогает с дочерними процессами.
  <https://docs.docker.com/engine/containers/multi-service_container/>
- Многоэтапная сборка позволяет собрать фронтенд и зависимости в отдельных стадиях и оставить в финальном образе только нужное.
  <https://docs.docker.com/build/building/multi-stage/>

## 3. Варианты (без выбора)

Ограничение стенда «один контейнер, только `PORT`, `GET /` на 8080» относится к каждому варианту ниже.

### 3.1. Где Dockerfile

| Вариант | Плюсы | Минусы |
|---|---|---|
| Один `Dockerfile` в корне | Ровно то, что собирает стенд | Сборка тянет контекст всего репозитория, нужен корневой `.dockerignore` |
| `Dockerfile` в корне + отдельные `backend/Dockerfile`, `frontend/Dockerfile` для локальной разработки/хостинга | Удобно для compose с внешним PostgreSQL | Две конфигурации расходятся; стенд использует только корневой |

### 3.2. Как процессы помещаются в один контейнер

| Вариант | Плюсы | Минусы |
|---|---|---|
| A. Nuxt SSR (Node) + Laravel (PHP) в одном образе, два процесса; Nuxt на `PORT`, `/api/**` проксируется в Laravel на внутреннем порту (`routeRules.proxy` или обратный прокси) | Сохраняется SSR и текущая схема `useAsyncData`; браузер ходит на один origin | Два рантайма (Node и PHP) в одном образе, больше размер; нужен супервизор/скрипт; расходится с рекомендацией «один сервис на контейнер» |
| B. Nuxt как статика (`nuxt generate` или `ssr: false`), раздаёт PHP-сервер (Nginx+FPM или FrankenPHP), Laravel на том же origin | Один рантайм в финальном образе (Node только на стадии сборки); проще процесс | Теряется SSR; `apiBase` фиксируется при сборке; нужен fallback маршрутов SPA на `index.html` и разведение `/api` и страниц |
| C. Laravel отдаёт фронтенд сам (статические файлы Nuxt в `public/`, catch-all маршрут) | Один процесс, один сервер | Смешение ответственности; те же минусы статической сборки |
| D. Nginx (или Caddy) впереди, за ним PHP-FPM и Node | Типичная продакшен-схема | Три процесса в контейнере, больше конфигурации |

Во всех вариантах `GET /` должен отдавать страницу фронтенда (не 404); `/up` Laravel можно использовать как внутреннюю проверку,
но стенд опрашивает именно `/`.

### 3.3. Как фронтенд обращается к API

| Вариант | Плюсы | Минусы |
|---|---|---|
| Относительный путь `/api` на том же origin | Нет CORS; не зависит от порта (`PORT` может быть любым) | Нужен прокси или общий сервер |
| Абсолютный `NUXT_PUBLIC_API_BASE` (как сейчас, `http://localhost:8000`) | Без изменений кода | Стенд не передаёт переменную, а браузер тестов видит только порт 8080; при SSR и в браузере адреса могут различаться |

### 3.4. База данных

| Вариант | Плюсы | Минусы |
|---|---|---|
| SQLite-файл внутри контейнера, миграции при старте | Работает на стенде без внешних сервисов; уже по умолчанию в `.env.example` | Данные эфемерны; README указывает PostgreSQL; конкурентные бронирования и блокировки в SQLite ведут себя иначе, чем в PostgreSQL |
| PostgreSQL внутри того же контейнера | Та же СУБД, что в README | Ещё один процесс и инициализация кластера при старте; рост образа и времени старта; против практики «один сервис на контейнер» |
| Внешний PostgreSQL через `DB_URL`/`DB_*`, а при их отсутствии — SQLite | PostgreSQL на хостинге и в локальном compose, стенд проходит на SQLite | Две СУБД в тестах и в проде; различия поведения нужно учитывать |
| Только внешний PostgreSQL | Одна СУБД везде | **Не проходит стенд**: БД там нет (пример — падение kitXIII) |

### 3.5. Миграции и ключ приложения

| Вариант | Плюсы | Минусы |
|---|---|---|
| `php artisan migrate --force` в entrypoint при каждом старте | Схема всегда актуальна, на стенде БД создаётся с нуля | Старт медленнее; при нескольких репликах нужен `--isolated` |
| Миграции на этапе сборки (только для SQLite-файла в образе) | Быстрый старт | Не подходит для внешней БД; данные «запекаются» в образ |
| `APP_KEY` из переменной окружения, при отсутствии — генерация при старте | Секрет не попадает в образ | Ключ меняется при каждом старте (сессии и шифрованные данные теряются) |
| `APP_KEY` зашит в образ | Стабилен | Секрет в образе; публичный репозиторий |

### 3.6. Порт

Стенд передаёт `PORT=8080`. Варианты: читать `PORT` в entrypoint и передавать серверу (Nuxt читает `PORT` сам;
PHP-серверу нужно указать явно) либо зафиксировать 8080 и задать `ENV PORT=8080` по умолчанию. Хостинги (Render и др.)
обычно тоже передают `PORT`, поэтому чтение переменной работает в обоих местах.

## 4. Распространённые практики (не требования Хекслета)

- Многоэтапная сборка: стадия `composer install --no-dev --optimize-autoloader`, стадия `npm ci && nuxt build`,
  финальный образ без инструментов сборки.
- `.dockerignore` для `node_modules`, `vendor`, `.nuxt`, `.output`, `.env`, `.git`, тестовых артефактов.
- Запуск от непривилегированного пользователя; права на запись только в `storage`, `bootstrap/cache` и каталог SQLite.
- Логи в stdout/stderr (`LOG_CHANNEL=stderr`), `APP_ENV=production`, `APP_DEBUG=false`.
- Закреплённые версии базовых образов (теги с версией или digest), совпадающие с версиями в `mise.toml`.
- `HEALTHCHECK` в Dockerfile стенд не использует (у него свой), но он полезен на хостинге.
- Отдельный `compose.yaml` для локального запуска с PostgreSQL — для разработчиков, стенд его не читает.

## 5. Открытые вопросы для задачи «Что входит в Docker-образ и как его запускать»

1. Сохраняем SSR Nuxt (вариант A/D) или переходим на статику (B/C)?
2. Какая СУБД в образе по умолчанию и нужен ли PostgreSQL для хостинга?
3. Откуда берётся `APP_KEY` в контейнере?
4. Нужен ли локальный compose с PostgreSQL помимо корневого Dockerfile?
5. Добавлять ли сборку образа и запуск smoke-проверки `GET /` на 8080 в наш `ci.yml`, чтобы не ждать включения тестов Хекслета?

## Источники

- `.github/workflows/hexlet-check.yml` в этом репозитории.
- hexlet/project-action, ветка `release`: `action.yml`, `src/index.js`, `src/routes.js`, `bin/run-tests.js`, `README.md`, `AGENTS.md` —
  <https://github.com/hexlet/project-action/tree/release>.
- Публичные логи hexlet-check: DolganoffVLD run 47812446428, kitXIII run 46167790725, SadyrbayevAsset run 45353521087,
  coffeeplanter run 47644968454, dmitry343 run 47449366566 (`gh run view <id> -R <owner>/ai-for-developers-project-386 --log`;
  GitHub хранит логи ограниченное время).
- <https://ru.hexlet.io/programs/ai-for-developers>, <https://files.hexlet.app/a/2ipc5m>.
- Laravel 13: <https://laravel.com/docs/13.x/deployment>, <https://laravel.com/docs/13.x/migrations>, <https://laravel.com/docs/13.x/database>.
- Nuxt 4: <https://nuxt.com/docs/4.x/getting-started/deployment>, <https://nuxt.com/docs/4.x/guide/going-further/runtime-config>,
  <https://nuxt.com/docs/4.x/guide/concepts/rendering>.
- Docker: <https://docs.docker.com/engine/containers/multi-service_container/>, <https://docs.docker.com/build/building/multi-stage/>.
