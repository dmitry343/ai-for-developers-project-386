# Исследование: release-please для монорепозитория TypeSpec + Laravel + Nuxt

Задача: [#9](https://github.com/dmitry343/ai-for-developers-project-386/issues/9) (карта [#6](https://github.com/dmitry343/ai-for-developers-project-386/issues/6)),
результат нужен для задачи [#25](https://github.com/dmitry343/ai-for-developers-project-386/issues/25) «Настройка release-please».

Документ содержит только факты и варианты с плюсами и минусами. Решение не выбрано.
Дата сбора: 2026-12-07.

## Источники

Ссылки на код закреплены по SHA, чтобы номера строк и содержимое не «уехали».

| Метка | Источник |
|---|---|
| [RP-README] | [googleapis/release-please, README.md](https://github.com/googleapis/release-please/blob/818e766791348adde830353b4f518a635a391ff7/README.md) |
| [RP-MANIFEST] | [docs/manifest-releaser.md](https://github.com/googleapis/release-please/blob/818e766791348adde830353b4f518a635a391ff7/docs/manifest-releaser.md) |
| [RP-CUSTOM] | [docs/customizing.md](https://github.com/googleapis/release-please/blob/818e766791348adde830353b4f518a635a391ff7/docs/customizing.md) |
| [RP-SCHEMA] | [schemas/config.json](https://github.com/googleapis/release-please/blob/818e766791348adde830353b4f518a635a391ff7/schemas/config.json) |
| [RP-SRC] | исходный код [`src/`](https://github.com/googleapis/release-please/tree/818e766791348adde830353b4f518a635a391ff7/src) того же коммита (файлы указаны в тексте) |
| [RPA-README] | [googleapis/release-please-action, README.md](https://github.com/googleapis/release-please-action/blob/011f3b3af81986071d936946e60ee80d35545e60/README.md) |
| [RPA-ACTION] | [release-please-action, action.yml](https://github.com/googleapis/release-please-action/blob/011f3b3af81986071d936946e60ee80d35545e60/action.yml) |
| [RPA-REL] | [релизы release-please-action](https://github.com/googleapis/release-please-action/releases) |
| [GH-TOKEN] | [GitHub Docs: GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token), исходный текст: [github/docs, `actions-do-not-trigger-workflows.md`](https://github.com/github/docs/blob/main/data/reusables/actions/actions-do-not-trigger-workflows.md) |
| [GH-SECURE] | [GitHub Docs: Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) |
| [GH-SETTINGS] | [GitHub Docs: Managing GitHub Actions settings for a repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository) |
| [REPO] | этот репозиторий и его настройки через `gh api` (состояние на дату сбора) |

Пометка **«вывод из кода»** означает, что поведение выведено из чтения исходников release-please, а не проверено запуском.

## Исходное состояние репозитория [REPO]

- Ни в `api/package.json`, ни в `frontend/package.json`, ни в `backend/composer.json` нет поля `version`.
  Имена пакетов: `api`, `frontend`, `laravel/laravel` (Composer). В корне нет `package.json`.
- Тегов и GitHub Releases нет (`gh api repos/.../tags` возвращает пустой список).
- В репозитории разрешены все три способа слияния PR: merge commit, squash и rebase.
  Для merge commit текст сообщения — заголовок PR (`merge_commit_message: PR_TITLE`),
  для squash заголовок — `COMMIT_OR_PR_TITLE`.
- Последний PR (#5) слит merge-коммитом. Его сообщение:
  `Merge pull request #5 from dmitry343/feat/home-page`, пустая строка, `feat(frontend): главная страница и заглушка бронирования`.
  Коммиты ветки при этом остались в истории `main` (`feat(frontend): add home page...`, два `style(frontend): ...`).
- Ветка `main` не защищена, rulesets нет: обязательных проверок для слияния сейчас нет.
- Настройки Actions репозитория: `default_workflow_permissions: read`,
  `can_approve_pull_request_reviews: false` (это флажок «Allow GitHub Actions to create and approve pull requests», он выключен).
- `ci.yml` запускается на `push` и `pull_request`, `hexlet-check.yml` — на `push` во все ветки и все теги.
  Сторонние actions закреплены по полному SHA с версией в комментарии, токен `contents: read`.
- `frontend/` проверяется `oxfmt --check`; в `frontend/.oxfmtrc.json` в исключениях нет ни `CHANGELOG.md`, ни `package.json`.

## Как работает release-please (кратко)

- Читает историю целевой ветки, разбирает Conventional Commits и держит открытым **Release PR** с поднятой версией и CHANGELOG.
  После слияния Release PR создаёт тег и GitHub Release [RP-README].
- Release PR помечается меткой `autorelease: pending`, после тега — `autorelease: tagged` [RP-CUSTOM], [RP-README].
- Release PR появляется только при наличии «releasable units»: коммитов `feat`, `fix`, `deps`.
  `chore` и `build` релиз не вызывают [RP-README, раздел «Release Please bot does not create a release PR»].
- Версия: `fix` → patch, `feat` → minor, `!` или `BREAKING CHANGE` → major [RP-README].
  До 1.0.0 поведение меняют `bump-minor-pre-major` и `bump-patch-for-minor-pre-major` [RP-MANIFEST].
- Принудительная версия: строка `Release-As: x.y.z` в теле коммита или `release-as` в конфиге
  (после релиза `release-as` надо убрать, иначе версия будет повторяться) [RP-README], [RP-MANIFEST].

## Режимы action: `release-type` или manifest

- Если в action задан `release-type`, используется простой режим без дальнейшей настройки.
  Без `release-type` action читает manifest-конфигурацию: `release-please-config.json` и `.release-please-manifest.json`
  (пути меняются входами `config-file` и `manifest-file`) [RPA-README].
- Manifest-режим подходит и для одного пакета, и для нескольких; для нескольких пакетов по умолчанию создаётся
  **один общий Release PR** (`separate-pull-requests: false`) [RP-MANIFEST], [RP-SCHEMA].
- Ключи `packages` — пути к каталогам относительно корня; `.` — особый путь для корня репозитория,
  он получает все коммиты [RP-MANIFEST], [RP-SRC `src/manifest.ts`].
- `release-type` по умолчанию в manifest — `node` [RP-MANIFEST].

## Какие файлы обновляет каждая стратегия [RP-SRC]

| Стратегия | Обновляемые файлы | Замечания |
|---|---|---|
| `simple` (`src/strategies/simple.ts`) | `CHANGELOG.md` (создаётся при отсутствии), `version.txt` | `version.txt` обновляется только если существует (`createIfMissing: false`); имя меняется опцией `version-file` |
| `node` (`src/strategies/node.ts`) | `package.json` (поле `version`), `package-lock.json` / `npm-shrinkwrap.json` (корневое `version` и `packages[""].version`), `CHANGELOG.md`; при наличии — `samples/package.json`, `changelog.json` | `package.json` обязателен, иначе ошибка `MissingRequiredFileError`. Updater записывает `version` и при его отсутствии (`src/updaters/node/package-json.ts`). Имя компонента по умолчанию — `name` из `package.json` |
| `php` (`src/strategies/php.ts`) | `CHANGELOG.md`, `composer.json` (поле `version` — **только если оно уже есть**), `VERSION` (если есть) | `src/updaters/php/root-composer-update-packages.ts`. Имя компонента по умолчанию пустое: стратегия не читает имя из `composer.json` (`getDefaultPackageName` из `base.ts` возвращает `package-name` или `''`). Свои секции CHANGELOG: видимы `feat`, `fix`, `perf`, `revert`, `chore`; `docs`, `style`, `refactor`, `test`, `build`, `ci` скрыты |

Любые другие файлы обновляются через `extra-files` [RP-CUSTOM]:

- текстовые файлы с аннотациями `x-release-please-version` (строка) или блоком `x-release-please-start-version` … `x-release-please-end`;
- JSON/YAML/TOML по `jsonpath`, XML по `xpath` (типы `json`, `yaml`, `toml`, `xml`, `generic`).

Так можно, например, держать версию в конфиге Nuxt или Laravel, не вводя `version` в `composer.json`.

## Стартовая версия и первый Release PR

- Для пакета без релизов используется `initial-version`, иначе **1.0.0**: `initialReleaseVersion()` в `src/strategies/base.ts`.
  В [RP-MANIFEST] сказано «currently 0.1.0 for "node"», но в текущем коде переопределения для `node` нет — документация, по-видимому, устарела (вывод из кода).
- Другой способ задать текущую версию — вручную записать её в `.release-please-manifest.json` (`{"путь": "0.1.0"}`); тогда следующая версия считается от неё [RP-MANIFEST].
- `.release-please-manifest.json` должен существовать на вершине целевой ветки, может быть `{}` [RP-MANIFEST].
- Без `bootstrap-sha` первый Release PR соберёт в CHANGELOG коммиты всей истории (в пределах `commit-search-depth`, по умолчанию 500).
  `bootstrap-sha` (полный SHA, исключительно) ограничивает начало; после первого слитого Release PR он игнорируется [RP-MANIFEST].

## Теги и компоненты

- Формат тега по умолчанию: `<component>-v<version>`. Если тегов вида `v<version>`, нужно `include-component-in-tag: false`,
  иначе release-please не найдёт предыдущий релиз (`Expected 1 releases, only found 0`) [RP-MANIFEST, «Subsequent Versions»].
  В схеме `include-component-in-tag` по умолчанию `true`, `include-v-in-tag` по умолчанию `true` [RP-SCHEMA]; у входа action `include-component-in-tag` по умолчанию `false` [RPA-ACTION], но в manifest-режиме настройки задаются в конфиге [RPA-README, «Package options»].
- Пустой компонент даёт тег `v<version>` (`getComponent()` в `src/strategies/base.ts`). Для `php` в этом репозитории компонент нужно задать явно (`component` или `package-name`), если нужны теги вида `backend-v…`.
- Связать версии нескольких компонентов можно плагином `linked-versions`: все компоненты группы получают наибольшую версию [RP-MANIFEST, «Plugins»].

## Как коммиты распределяются по компонентам

- Коммит относится к компоненту по **изменённым файлам**, а не по scope: `src/util/commit-split.ts` сопоставляет путь файла с ключами `packages`.
  Scope (`feat(frontend): …`) только разбирается и попадает в запись CHANGELOG (`scope` в `src/commit.ts`).
- Файлы в корне репозитория (`mise.toml`, `README.md`, `hk.pkl`) и каталоги вне `packages` (`.github/`, `docs/`, `scripts/`) не относятся ни к одному компоненту.
  Исключение — пакет `.`: он получает все коммиты (`src/manifest.ts`).
- Коммит, затрагивающий несколько каталогов (например, изменение `api/main.tsp` вместе с перегенерированным SDK в `frontend/app/api/generated/`), попадёт в CHANGELOG каждого затронутого компонента.
- `exclude-paths` исключает коммиты, у которых **все** файлы лежат в указанных путях [RP-SCHEMA].

## Conventional Commits вида `type(scope): описание`

- Формат `type(scope)!: subject` поддерживается парсером (`src/commit.ts`); `BREAKING CHANGE:` и `BREAKING-CHANGE:` в теле распознаются.
- Несколько изменений в одном коммите описываются дополнительными conventional-строками внизу сообщения или блоками `BEGIN_NESTED_COMMIT`/`END_NESTED_COMMIT` [RP-README], [RP-SRC `splitMessages`].
- Строка `Co-Authored-By: …` в конце сообщения — обычный footer; отдельного правила для неё нет (вывод из кода).
- Кириллица в описании ограничений не имеет: парсер работает со строками без проверки языка (вывод из кода).
- Видимые секции CHANGELOG по умолчанию задаёт пресет `conventional-changelog-conventionalcommits`; меняются через `changelog-sections`
  (`src/changelog-notes/default.ts`). Для `php` список секций задан в стратегии (см. таблицу выше).
  Тип `style`, которым в репозитории оформлены изменения внешнего вида frontend, не является releasable unit и по умолчанию скрыт.

## Merge-коммиты и squash

- [RP-README] «**highly** recommend» squash-merge для линейной истории. Слияние самого Release PR допускается обоими способами («Both squash-merge and merge commits work with Release PRs»).
- `BEGIN_COMMIT_OVERRIDE` … `END_COMMIT_OVERRIDE` в описании PR (правка заметок после слияния) **не работает при обычном merge** [RP-README].
- История берётся GraphQL-запросом `history` по целевой ветке (`src/github.ts`, `mergeCommitsGraphQL`), то есть в неё входят и коммиты веток, и сам merge-коммит.
- Сообщение merge-коммита делится функцией `splitMessages` (`src/commit.ts`) по пустой строке, за которой идёт conventional-заголовок.
  Проверено на сообщении `db50beb` (PR #5): оно делится на `Merge pull request #5 …` (не разбирается и пропускается) и `feat(frontend): главная страница и заглушка бронирования` (разбирается как `feat`).
  **Вывод из кода:** при merge-коммитах с настройкой `PR_TITLE` в CHANGELOG попадут и коммиты ветки, и заголовок PR, то есть одно изменение может появиться дважды (для PR #5 — две записи `feat`).
- Файлы для разбиения по компонентам при merge-коммите берутся из REST API коммита (`backfillFiles: true` в `src/manifest.ts`, ветка «no squashed merge commit» в `src/github.ts`) (вывод из кода).

## Токен, права и запуск CI на Release PR

### Что требует action

- Права workflow: `contents: write`, `pull-requests: write`, `issues: write` (метки) [RPA-README, «Workflow Permissions»].
  Метки можно отключить `skip-labeling` [RPA-ACTION].
- По умолчанию используется `GITHUB_TOKEN` (`default: ${{ github.token }}`) [RPA-ACTION].
- Чтобы `GITHUB_TOKEN` мог создавать PR, нужен флажок «Allow GitHub Actions to create and approve pull requests» в Settings → Actions → General.
  Для новых репозиториев личного аккаунта он выключен по умолчанию [GH-SETTINGS]; в этом репозитории он сейчас выключен [REPO].

### Поведение `GITHUB_TOKEN` [GH-TOKEN]

- События, вызванные `GITHUB_TOKEN`, не создают новых запусков workflow, кроме:
  - `workflow_dispatch` и `repository_dispatch` — создают всегда;
  - `pull_request` с типами `opened`, `synchronize`, `reopened`: если PR создан или обновлён workflow с `GITHUB_TOKEN`,
    запуски создаются в состоянии **approval-required**; в PR появляется баннер, и пользователь с правом записи нажимает **Approve workflows to run**.
    Другие типы (`labeled`, `edited`, `closed`) запусков не создают.
- По файлу фичи в github/docs (`data/features/actions-github-token-pull-request-approval.yml`) поведение с подтверждением действует на GitHub.com (`fpt`) и GHEC; там же сказано «currently rolling out on dotcom».
- [RPA-README] (написан раньше) утверждает, что ресурсы, созданные с `GITHUB_TOKEN`, не запускают workflow, и рекомендует PAT, если нужен CI на Release PR.

Последствия для этого репозитория:

- `ci.yml` по событию `pull_request` на Release PR — запустится только после ручного подтверждения; по `push` в ветку Release PR — не запустится.
- `hexlet-check.yml` (только `push`) не запустится ни на ветке Release PR, ни на теге релиза.
- Workflow на событиях `release` / `push` тегов не запустятся от тегов и релизов, созданных с `GITHUB_TOKEN`.
- Слияние Release PR человеком — обычный `push` в `main` от пользователя: `ci.yml` и `hexlet-check.yml` на `main` запустятся.

### Варианты токена

| Вариант | Плюсы | Минусы |
|---|---|---|
| `GITHUB_TOKEN` | Без секретов и внешних сущностей; токен живёт только во время job | Нужно включить флажок создания PR; CI на Release PR — только после ручного «Approve workflows to run» (функция в развёртывании); теги и релизы не запускают workflow, `hexlet-check` на ветке и теге не запускается |
| Personal Access Token (fine-grained) в секрете | CI и `hexlet-check` запускаются как от пользователя; это вариант из [RPA-README] | Долгоживущий секрет, привязанный к личному аккаунту; нужно продлевать; действия видны как действия владельца |
| Токен GitHub App (например, через `actions/create-github-app-token`, последний релиз v3.4.0) | Короткоживущий токен; события запускают workflow; действия от имени бота, а не человека | Нужно создать и установить App, хранить App ID и приватный ключ в секретах; ещё один сторонний action для закрепления по SHA |
| `GITHUB_TOKEN` + явный `workflow_dispatch` CI из release-workflow | `workflow_dispatch` всегда создаёт запуск [GH-TOKEN] | Нужен триггер `workflow_dispatch` в `ci.yml` и право `actions: write`; отображение такого запуска как проверки PR не проверялось |

## Закрепление action по SHA

- [GH-SECURE] рекомендует lockfile зависимостей workflow, а если его нет — закреплять actions по полному SHA коммита:
  тег можно передвинуть или удалить. Dependabot не создаёт алертов уязвимостей для actions, закреплённых по SHA (обновления версий при этом работают).
- Актуальные версии [RPA-REL], SHA получены через `gh api repos/googleapis/release-please-action/commits/<tag>`:

  | Тег | Дата | SHA коммита | Комментарий |
  |---|---|---|---|
  | `v5.0.0` (= `v5`) | 2026-04-22 | `45996ed1f6d02564a971a2fa1b5860e934307cf7` | BREAKING: runtime `node24`; release-please 17.6.0 |
  | `v4.4.1` | 2026-04-13 | `5c625bfb5d1ff62eadeeb3772007f7f66fdcf071` | release-please 17.3.0 |

- Примеры в [RPA-README] по-прежнему используют `@v4`.
- В `main` action после `v5.0.0` уже есть неопубликованный `fix: bump release-please from 17.6.0 to 17.6.1`.
  Сам release-please вышел до v17.12.0 (2026-12-03), action его ещё не включает.
- Формат строки в стиле `ci.yml`: `uses: googleapis/release-please-action@45996ed1f6d02564a971a2fa1b5860e934307cf7 # v5.0.0`.

## Варианты структуры релизов

### A. Один релиз всего репозитория: пакет `.` со стратегией `simple`

- Конфиг: `packages: {".": {"release-type": "simple"}}` (или action с `release-type: simple`).
- Файлы: `CHANGELOG.md` и `version.txt` в корне; тег `v1.2.3` (компонент пустой).
- Плюсы: одна версия приложения, один CHANGELOG, учитываются все коммиты, включая `ci`, `build` и корневые файлы; меньше всего конфигурации.
- Минусы: версия не попадает в `package.json` и `composer.json` без `extra-files`; нужно создать `version.txt`; в CHANGELOG смешаны изменения api, backend и frontend (scope виден в записи).

### B. Один релиз, но версия в файлах пакетов: `.` (`simple`) + `extra-files`

- `extra-files` с `type: json` и `jsonpath: $.version` для `api/package.json`, `frontend/package.json`; для backend — JSON по `jsonpath` или текстовая аннотация.
- Плюсы: одна версия видна во всех пакетах.
- Минусы: `package-lock.json` через `simple` не обновляется (это делает только стратегия `node`), версии в `package.json` и `package-lock.json` расходятся, если не добавить lock-файлы в `extra-files`; больше конфигурации.

### C. Три компонента: `api` (`node`), `frontend` (`node`), `backend` (`php`)

- Плюсы: отдельные версии и CHANGELOG для каждой части; `node` сам обновляет `package.json` и `package-lock.json`; общий Release PR по умолчанию.
- Минусы:
  - для `php` нужен явный `component`, иначе тег `v…` без префикса; `composer.json` обновится, только если в нём есть `version`;
  - изменения контракта (`api/` + сгенерированный SDK в `frontend/`) попадут в оба CHANGELOG;
  - изменения в `.github/`, `docs/`, `scripts/` и корневых файлах ни в один CHANGELOG не попадут;
  - три тега и три GitHub Release на релиз; приложение разворачивается целиком (Docker), отдельных версий частей потребителю не видно.

### D. Компоненты из варианта C + плагин `linked-versions`

- Плюсы: одинаковая версия у всех частей при раздельных CHANGELOG.
- Минусы: всё ещё три тега и три релиза; при отсутствии изменений в части её версия поднимается вместе с группой.

### E. Пакет `.` плюс компоненты

- `.` получает все коммиты, компоненты — свои; `exclude-paths` у `.` может убрать каталоги компонентов [RP-MANIFEST].
- Плюсы: общий CHANGELOG приложения и частные CHANGELOG частей.
- Минусы: самая сложная конфигурация; одно изменение описывается в двух местах.

## Риски, которые стоит проверить при настройке

- **Форматирование.** `npm run format:check` (oxfmt) проверяет Markdown и JSON в `frontend/`. Если CHANGELOG или `package.json` окажутся в `frontend/`,
  сгенерированный release-please текст может не совпасть с форматом oxfmt, и `mise run check` упадёт на Release PR. Не проверялось запуском.
  Варианты: положить CHANGELOG вне `frontend/` (`changelog-path` или вариант A), добавить файл в `ignorePatterns`.
- **Merge-коммиты.** Пока PR сливаются merge-коммитом с заголовком PR в сообщении, записи в CHANGELOG могут дублироваться (см. раздел про merge-коммиты).
  Варианты: squash-merge, отключение merge commit в настройках репозитория, `merge_commit_message` не `PR_TITLE`.
- **Первый Release PR** без `bootstrap-sha` включит всю историю (20 коммитов на дату сбора, включая merge-коммит PR #5).
- **Флажок создания PR** для `GITHUB_TOKEN` сейчас выключен: с `GITHUB_TOKEN` action не сможет открыть Release PR, пока его не включить.
- **Обязательных проверок нет:** Release PR можно слить, даже если CI не запускался (относится к варианту с `GITHUB_TOKEN`).

## Открытые вопросы для задачи #25

- Одна версия приложения или отдельные версии частей (варианты A–E)?
- Стартовая версия (`initial-version`, запись в manifest) и точка начала истории (`bootstrap-sha`)?
- Какой токен: `GITHUB_TOKEN` с подтверждением запусков, PAT или GitHub App?
- Способ слияния PR: оставить merge-коммиты или перейти на squash?
- Какие типы коммитов показывать в CHANGELOG (`changelog-sections`), нужны ли `style`, `docs`, `ci`?
- `v5.0.0` или `v4.4.1` action (разница — runtime `node24` и версия release-please)?
