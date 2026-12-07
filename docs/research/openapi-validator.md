# Исследование: валидатор OpenAPI 3.1 для Pest/Laravel

Тикет: [#41](https://github.com/dmitry343/ai-for-developers-project-386/issues/41). Вход: стратегия тестирования из [#23](https://github.com/dmitry343/ai-for-developers-project-386/issues/23). Каждый ответ API-тестов проверяется по `api/openapi.yaml`. Запросы тоже проверяются, кроме намеренно невалидных в тестах на 422.

Здесь только факты и сравнение, решение не выбрано. Данные собраны 2026-12-07 по GitHub, Packagist и исходному коду пакетов, плюс прогон в отдельной папке вне репозитория.

## Что требуется от валидатора

- `api/openapi.yaml` объявляет `openapi: 3.1.0`. Его генерирует TypeSpec, поэтому в документе есть конструкции 3.1:
  - `$ref` с соседними ключами `description` и `examples` (свойство `Health.status`);
  - `examples` (массив) в схемах;
  - в будущих схемах вероятны `type: [X, "null"]` для nullable-полей и `const`.
- Тесты пишутся на Pest 5.3 (под ним PHPUnit 13). В `backend/composer.lock` стоят `pestphp/pest` v5.3.7 и `phpunit/phpunit` 13.4.7. Ответы в тестах — Laravel `TestResponse`.
- Целевой стек: PHP 8.5 (`mise.toml`, `[vars] php = "8.5.12"`), Laravel 13 (`laravel/framework: ^13.17`).
- Нужно уметь проверять ответ отдельно от запроса.

## Методика проверки

Пакеты ставились в отдельные Composer-проекты в scratch-папке на PHP 8.5.12 и Composer 2.11.3. Зависимости `backend/` не менялись. Проверялись два документа:

1. **Настоящий `api/openapi.yaml`**: `GET /api/health`, ответы `{"status":"ok"}` (валиден), `{"status":"bad"}` и `{}` (невалидны).
2. **Пробный документ OpenAPI 3.1** с операцией `POST /api/bookings`. Тело запроса — `{name: string, minLength 1}` (обязательно). Ответ 201 — схема `Booking`, ответ 422 — `ValidationError`. В `Booking`:
   - `note: type: [string, "null"]` с `examples`;
   - `tags: type: [array, "null"]`, `items: string`;
   - `kind: const: booking`;
   - `count: {$ref: Count, maximum: 10}`, где `Count` — `integer` с `exclusiveMinimum: 0` (числовая форма 3.1). Это ограничение-сосед `$ref`.
   - `status: {$ref: Kind, description, examples}`. Здесь соседи `$ref` — только аннотации, как у TypeSpec.

Каждое тело ответа подавалось валидатору, затем вердикт сравнивался с ожидаемым. Отдельно проверялся сценарий «невалидный запрос `{}` → ответ 422 с валидным телом».

### Результаты прогона (только проверка ответа)

| Случай | Ожидание | league 0.24 (через osteel 0.15) | Spectator 3.0.4 | Gesso 2.11.1 | opis/json-schema 2.6.3 напрямую |
|---|---|---|---|---|---|
| health `{"status":"ok"}` | валиден | ✅ | ✅ | ✅ | ✅ |
| health `status: bad` | невалиден | ✅ | ✅ | ✅ | ✅ |
| health `{}` | невалиден | ✅ | ✅ | ✅ | ✅ |
| `note: null`, `tags: null` | валиден | ✅ | ✅ | ✅ | ✅ |
| `note: "hi"`, `tags: ["a"]` | валиден | ❌ исключение `InvalidSchema: items MUST be present if the type is array` | ✅ | ✅ | ✅ |
| `note: 123` (`type: [string, null]`) | невалиден | ✅ | ✅ | ✅ | ✅ |
| `tags: [1]` | невалиден | ⚠️ отклонён, но по ошибке схемы (`items MUST be present…`), а не по данным | ✅ | ✅ | ✅ |
| `kind: other` (`const`) | невалиден | ❌ принят | ✅ | ✅ | ✅ |
| `count: 11` (`maximum` рядом с `$ref`) | невалиден | ❌ принят | ❌ принят | ✅ | ✅ |
| `count: 0` (числовой `exclusiveMinimum`) | невалиден | ❌ принят | ✅ | ✅ | ✅ |
| `status: x` (`enum` через `$ref` с соседями-аннотациями) | невалиден | ✅ | ✅ | ✅ | ✅ |
| 422, валидное тело | валиден | ✅ | ✅ | ✅ | ✅ |
| 422, `errors.name` строка вместо массива | невалиден | ✅ | ✅ | ✅ | ✅ |

Проверка только ответа при невалидном запросе (`{}` → 422 с валидным телом):

- osteel/league: запрос и ответ проверяются отдельными вызовами `validate()`, проверять запрос не обязательно. Запрос `{}` отклоняется как невалидный.
- Spectator: `assertInvalidRequest()` и `assertValidResponse(422)` на одном ответе прошли.
- Gesso, Laravel-адаптер (Testbench 11 / Laravel 13.45, `auto_assert` и `auto_validate_request` включены):
  - невалидный запрос с ответом 422 по умолчанию не роняет тест;
  - `withoutRequestValidation()` тоже работает;
  - невалидное тело 422 при отключённой проверке запроса роняет тест;
  - невалидный запрос с ответом 201 роняет тест;
  - ответ с нарушенным `const` роняет тест без явного assert.

Не прогонялись: kirschbaum (работает на том же движке league 0.24, см. ниже), justinrainbow/json-schema (нет реализации 2020-12, см. ниже), rasuvaeff/openapi-contract и duyler/openapi.

## Кандидаты

### league/openapi-psr7-validator (thephpleague)

- Последний релиз 0.24 — 2026-05-08. Релизы 0.23 и 0.24 только обновили CI и зависимости ([0.23](https://github.com/thephpleague/openapi-psr7-validator/releases/tag/0.23), [0.24](https://github.com/thephpleague/openapi-psr7-validator/releases/tag/0.24)). Предыдущий релиз 0.22 вышел 2024-01-10.
- Около 21 млн загрузок, около 986 тыс. в месяц ([Packagist](https://packagist.org/packages/league/openapi-psr7-validator)). 79 открытых issues и PR.
- Матрица CI заканчивается на PHP 8.4 ([workflow](https://github.com/thephpleague/openapi-psr7-validator/tree/master/.github/workflows)). На PHP 8.5.12 пакет работал без ошибок.
- Документ разбирает форк [devizzent/cebe-php-openapi](https://github.com/DEVizzent/cebe-php-openapi) 1.1.6 (2026-11-06). Он читает 3.1 и умеет `const` в модели ([#36](https://github.com/DEVizzent/cebe-php-openapi/issues/36)). Открыты задачи про numeric `exclusiveMinimum`/`exclusiveMaximum` ([#24](https://github.com/DEVizzent/cebe-php-openapi/issues/24)) и словарь applicator 3.1 ([#25](https://github.com/DEVizzent/cebe-php-openapi/issues/25), [#26](https://github.com/DEVizzent/cebe-php-openapi/issues/26)).
- Схемы проверяет собственный движок для OpenAPI 3.0, а не библиотека JSON Schema. В `src/Schema/SchemaValidator.php` нет ключевых слов `const`, `prefixItems`, `if/then/else`, `unevaluated*`, `dependent*`. `exclusiveMinimum`/`exclusiveMaximum` приводятся к `bool` и действуют только вместе с `minimum`/`maximum`. Отсюда результаты прогона: `const` и numeric `exclusiveMinimum` игнорируются.
- Поддержка 3.1 не заявлена и не сделана:
  - issue [#163 «OpenAPI v3.1 Support»](https://github.com/thephpleague/openapi-psr7-validator/issues/163) открыт. Участник там пишет, что валидация схем построена под 3.0, а мультитипы несовместимы с текущей архитектурой;
  - PR [#203](https://github.com/thephpleague/openapi-psr7-validator/pull/203) открыт с 2023-06-13, PR [#276](https://github.com/thephpleague/openapi-psr7-validator/pull/276) — с 2026-11-04. Оба про `items MUST be present if the type is array` для `type: [array, null]`.
- Форки на Packagist (`gpht/…`, `helios-ag/…`, `napojse/…`, `asteriskpound/…`) описаны как валидаторы «OpenAPI (3.0.2)», у каждого меньше 1000 загрузок.

### osteel/openapi-httpfoundation-testing

- Последний релиз v0.15 — 2026-08-25. Требует `league/openapi-psr7-validator ^0.24`, `symfony/http-foundation ^5.0.9…^8.0`, PHP `^8.0` ([Packagist](https://packagist.org/packages/osteel/openapi-httpfoundation-testing)). CI гоняет PHP 8.0–8.6.
- Это мост: `Request`/`Response` из HttpFoundation через Symfony PSR-7 Bridge и `nyholm/psr7` превращаются в PSR-7 и уходят в league ([README](https://github.com/osteel/openapi-httpfoundation-testing#readme)). Laravel `TestResponse::baseResponse` — объект HttpFoundation.
- API: `$validator->validate($responseOrRequest, '/path', 'post')`, при ошибке бросается `ValidationException`. Ответ проверяется без запроса.
- В README написано «OpenAPI (3+)». Issue про 3.1 ([#18](https://github.com/osteel/openapi-httpfoundation-testing/issues/18), [#26](https://github.com/osteel/openapi-httpfoundation-testing/issues/26), [#44](https://github.com/osteel/openapi-httpfoundation-testing/issues/44)) закрыты: пакет делегирует league, собственной валидации схем у него нет. Поэтому ограничения 3.1 те же, что у league, и прогон это подтвердил.

### kirschbaum-development/laravel-openapi-validator

- Последний релиз 2.0.2 — 2026-06-16. Требует `illuminate/support ^10…^13`, `league/openapi-psr7-validator ^0.14…^0.24`, PHP `^8.0` ([Packagist](https://packagist.org/packages/kirschbaum-development/laravel-openapi-validator)). CI: PHP 8.3–8.5 × Laravel 10–13.
- Трейт для тестов автоматически проверяет запрос и ответ при каждом `get`/`postJson` и т. п. Есть `withoutRequestValidation()` (ответ проверяется дальше), `withoutResponseValidation()`, `withoutValidation()` и пропуск по кодам ответа, по умолчанию `5xx` ([README](https://github.com/kirschbaum-development/laravel-openapi-validator#skipping-validation)).
- Валидация идёт через league. Поддержка 3.1 нигде не упоминается, issues про 3.1 не найдены. Ограничения 3.1 те же, что у league; это вывод из зависимости, прогоном не проверялось.

### hotmeteor/spectator

- Последний релиз v3.0.4 — 2026-08-23. v3.0.0 (2026-04-28) поднял минимум до PHP 8.3 и Laravel 12 ([release](https://github.com/hotmeteor/spectator/releases/tag/v3.0.0)). Требует `cebe/php-openapi ^1.7`, `opis/json-schema ^2.3`, `laravel/framework >=12.0`. CI: PHP 8.3–8.5 × Laravel 12–13. Около 2,6 млн загрузок, около 283 тыс. в месяц ([Packagist](https://packagist.org/packages/hotmeteor/spectator)).
- Middleware добавляется в группы из `spectator.middleware_groups` (по умолчанию `['api']`). Он проверяет запрос и ответ и сохраняет исключения отдельно. В `TestResponse` появляются макросы `assertValidRequest()`, `assertInvalidRequest()`, `assertValidResponse(?int)`, `assertInvalidResponse()`. Ответ можно проверить без запроса: вызывается только `assertValidResponse` ([README](https://github.com/hotmeteor/spectator#readme), `src/Assertions.php`, `src/Middleware.php`).
- Проверка вызывается явно. Сама собой она в каждом тесте не запускается: если не вызвать `assertValidResponse`, ошибка схемы останется незамеченной.
- Документ разбирает оригинальный `cebe/php-openapi` 1.8.0 (2025-05-07). Его README говорит о 3.0.x, issue [#101 «Support OpenAPI 3.1»](https://github.com/cebe/php-openapi/issues/101) открыт.
- Схему проверяет `opis/json-schema` с черновиком по умолчанию 2020-12. Перед этим Spectator переводит `nullable` в стиль 3.1 (`AbstractValidator::migrateNullableTo31Style`). Поэтому `type: [..., null]`, `const` и numeric `exclusiveMinimum` работают.
- При разрешении `$ref` cebe отбрасывает соседние ключи. Аннотации (`description`, `examples`) это не затрагивает. Ограничение рядом с `$ref` (`maximum: 10` в прогоне) теряется молча.

### studio-design/gesso (бывший studio-design/openapi-contract-testing)

- Репозиторий создан 2026-02-19 организацией studio-design, лицензия MIT, 10 звёзд. За 10 месяцев 54 релиза. Стабильная ветка v2.11.1 вышла 2026-12-07, параллельно идёт v3.0.0-beta.3 того же дня. `main` — уже 3.x ([releases](https://github.com/studio-design/gesso/releases)). Пакет `studio-design/openapi-contract-testing` помечен на Packagist как abandoned в пользу `studio-design/gesso`. Около 49 тыс. загрузок, около 37 тыс. в месяц ([Packagist](https://packagist.org/packages/studio-design/gesso)).
- Требует PHP `^8.3`, `opis/json-schema ^2.6.2`. Ветка 2.x требует ещё `phpunit/phpunit ^12 || ^13`, в 3.x PHPUnit перенесён в `suggest`. Для YAML нужен `symfony/yaml`, он тоже в `suggest`.
  - CI: PHP 8.3–8.6, Pest 4 и 5 (Pest 5 на PHP 8.4–8.6).
  - В require-dev стоит `orchestra/testbench ^9 || ^10 || ^11`, то есть Laravel 11–13.
  - На PHP 8.5.12 + Testbench 11.3.1 (Laravel 13.45) + PHPUnit 13.4.8 адаптер работал.
- README заявляет 3.0, 3.1 и 3.2 с явным определением версии: Draft 07 для 3.0 и нативная 2020-12 для 3.1/3.2 через `opis/json-schema` ([README](https://github.com/studio-design/gesso#readme)). Для доказательства в CI прогоняются:
  - официальные примеры OAI;
  - [JSON Schema Test Suite](https://github.com/json-schema-org/JSON-Schema-Test-Suite). README сообщает, что конвертация меняет вердикт в 11 из 3784 случаев, каждый задокументирован (`docs/conformance.md`).
- Интеграция:
  - Laravel — трейт `ValidatesOpenApiSchema`. Есть `auto_assert`, то есть проверка каждого ответа без явного вызова, и `auto_validate_request`.
  - Pest — expectations `toMatchOpenApiResponseSchema()` / `toMatchOpenApiRequestSchema()`.
  - Есть также адаптеры PSR-7 и Symfony HttpFoundation ([docs/setup.md](https://github.com/studio-design/gesso/blob/main/docs/setup.md), [Pest quickstart](https://github.com/studio-design/gesso/blob/main/docs/quickstarts/pest.md)).
- Чтобы проверять только ответ, есть три способа:
  - `withoutRequestValidation()` для одного запроса;
  - `#[SkipOpenApi(reason: …)]`, он отключает только auto-assert;
  - настройка `validation.skip_request_validation_response_codes`, по умолчанию `['422', '400']`. Если ответ имеет такой код и он задокументирован в операции, ошибка запроса понижается до Skipped.

  Есть и `expectInvalidRequest()`, чтобы утверждать невалидность запроса ([docs/setup.md](https://github.com/studio-design/gesso/blob/main/docs/setup.md)).
- Прогон: все 13 случаев совпали с ожиданием, включая `$ref` с ограничением-соседом.
- Ограничения:
  - для загрузки спецификации нужна регистрация PHPUnit-расширения `OpenApiCoverageExtension` в `phpunit.xml`, или в Laravel конфиг `gesso.php`;
  - спецификация ищется по имени в `spec_base_path`, `api/openapi.yaml` лежит вне `backend/`, путь придётся указать;
  - конструкторы внутренних классов менялись между версиями. Например, в 2.11 `OpenApiResponseValidator` требует `StrictRequiredTracker`, а README `main` (3.x) показывает вызов без аргументов.

### Другие 3.1-совместимые пакеты (не прогонялись)

- **rasuvaeff/openapi-contract**: заявляет PSR-7 валидацию OpenAPI 3.0/3.1 поверх `opis/json-schema`, PHP 8.3–8.6. В README сказано, что в 3.1 соседи `$ref` применяются в дополнение к ссылке. Первый релиз вышел 2026-08-29, последний v0.19.0 — 2026-11-23. 0 звёзд, около 4,5 тыс. загрузок ([GitHub](https://github.com/rasuvaeff/openapi-contract)). Интеграции с Laravel нет.
- **duyler/openapi**: заявляет OpenAPI 3.2 с ветками для 3.0/3.1 и собственную реализацию JSON Schema 2020-12, PHP `^8.4`, PSR-7. Последняя версия 0.11.0 — 2026-11-03, 7 звёзд, около 1,6 тыс. загрузок ([GitHub](https://github.com/duyler/openapi)). Интеграции с Laravel нет.
- **membrane/membrane** (PHP `^8.4`) построен на devizzent/cebe-php-openapi. **fissible/accord** построен на оригинальном cebe/php-openapi. Проверку 3.1 не изучали.

## Запасной вариант: JSON Schema из `components` библиотекой 2020-12

### opis/json-schema

- Последний релиз 2.6.3 — 2026-11-24, PHP `^7.4 || ^8.0`. Около 68 млн загрузок, около 7,3 млн в месяц ([Packagist](https://packagist.org/packages/opis/json-schema)). Поддерживает draft 2020-12, 2019-09, 07 и 06 ([README](https://github.com/opis/json-schema#readme)). Черновик по умолчанию — 2020-12 (`SchemaParser::DEFAULT_DRAFT`).
- В прогоне весь документ OpenAPI регистрировался как сырой JSON-документ (`resolver()->registerRaw`). Затем тело проверялось по JSON-указателю `…#/paths/~1api~1bookings/post/responses/201/content/application~1json/schema`. Внутренние `$ref` вида `#/components/schemas/…` разрешились, все 13 случаев совпали с ожиданием.
- Чего нет и что пришлось бы написать самим (это и делают Spectator и Gesso):
  - сопоставление запроса с шаблоном пути и методом;
  - выбор ответа по коду, включая `default` и `4XX`, и по `content-type`;
  - проверка параметров пути и query, заголовков, `required` у `requestBody`;
  - понятный текст ошибки в тесте.
- Особенности:
  - словарь OpenAPI (`discriminator`, `xml`, `externalDocs`, `example`) opis не знает;
  - `format` по умолчанию проверяется (`allowFormats => true`), хотя в 2020-12 это аннотация;
  - у opis есть собственные расширения (`$filters`, `$map` и т. п.), по умолчанию включены.

  Как эти особенности влияют на документ TypeSpec, не проверялось.

### justinrainbow/json-schema

- Последний релиз 6.16.0 — 2026-11-27. README заявляет Draft-3, 4, 6, 7 и 2019-09 ([README](https://github.com/jsonrainbow/json-schema#readme)). Идентификатор 2020-12 в `DraftIdentifiers` есть, но в `src/JsonSchema/Constraints/Drafts/` есть только `Draft06`, `Draft07`, `Draft2019`, реализации 2020-12 нет. Для 3.1, где диалект схем — 2020-12, пакет не подходит.

## Сводка

| | league 0.24 | osteel 0.15 | kirschbaum 2.0.2 | Spectator 3.0.4 | Gesso 2.11.1 | opis напрямую |
|---|---|---|---|---|---|---|
| `type: [X, null]` | частично: скаляры да, `[array, null]` ломается | как league | как league (не прогонялось) | да | да | да |
| `const` | нет (молча) | нет | нет | да | да | да |
| numeric `exclusiveMinimum` | нет (молча) | нет | нет | да | да | да |
| ограничение рядом с `$ref` | нет | нет | нет | нет (молча) | да | да |
| аннотации рядом с `$ref`, `examples` | не мешают | не мешают | не мешают | не мешают | не мешают | не мешают |
| интеграция | PSR-7 | HttpFoundation / PSR-7 | Laravel, авто на каждый запрос | Laravel `TestResponse`, явные assert | Laravel (авто), Pest, HttpFoundation, PSR-7 | нет, пишется самим |
| только ответ без запроса | да | да | `withoutRequestValidation()` | `assertValidResponse` без `assertValidRequest` | `withoutRequestValidation()`, авто-пропуск для 422/400 | да |
| PHP 8.5 в CI | нет (до 8.4) | да | да | да | да | — |
| Laravel 13 | — | — | да | да | да (Testbench 11) | — |
| последний релиз | 2026-05-08 | 2026-08-25 | 2026-06-16 | 2026-08-23 | 2026-12-07 | 2026-11-24 |
| загрузок в месяц | ~986 тыс. | ~179 тыс. | ~85 тыс. | ~283 тыс. | ~37 тыс. | ~7,3 млн |
