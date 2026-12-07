# Исследование: защита от пересечения Встреч при одновременных Бронированиях

Issue: [#7](https://github.com/dmitry343/ai-for-developers-project-386/issues/7) (родитель — #6, блокирует #16).
Дата: 2026-12-07. Документ содержит только факты и сравнение вариантов; решение не выбрано.

## Вопрос

Как в Laravel 13 гарантировать, что интервалы Встреч не пересекаются (примыкание разрешено),
даже если два Гостя одновременно выполняют Бронирование? Для каждого варианта: надёжность,
воспроизведение гонки в тесте (Pest), поддержка в миграциях Laravel, какое исключение ловить,
чтобы вернуть конфликт.

## Исходное состояние проекта

| Факт | Где |
|---|---|
| Laravel установлен в версии 13.45.0 (`^13.17` в composer.json) | `backend/vendor/laravel/framework/src/Illuminate/Foundation/Application.php` |
| PHP 8.5.12 | README, «Версии инструментов» |
| Pest `^5.3` + `pestphp/pest-plugin-laravel` | `backend/composer.json` |
| По умолчанию `DB_CONNECTION=sqlite` | `backend/.env.example` |
| В README в разделе «Стек» указан PostgreSQL | `README.md` |
| Тесты работают на SQLite `:memory:` | `backend/phpunit.xml` |
| SQLite-подключение: `transaction_mode => 'DEFERRED'`, `busy_timeout => null`, `journal_mode => null` | `backend/config/database.php` |
| `RefreshDatabase` в `tests/Pest.php` закомментирован | `backend/tests/Pest.php` |

## Общая суть гонки

Наивное Бронирование — «проверить, что слот свободен, затем вставить Встречу» (check-then-insert).
Два параллельных запроса могут оба пройти проверку до того, как любой из них вставит строку.
`SELECT … FOR UPDATE` не помогает напрямую: он блокирует только строки, которые запрос вернул,
а пересекающейся Встречи ещё нет (PostgreSQL: «the rows that are locked are exactly those that are
returned by the query», [SELECT, The Locking Clause](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE)).

Условие пересечения для полуоткрытых интервалов `[start, end)`: `a.start < b.end AND b.start < a.end`.
При таком сравнении примыкающие интервалы (`a.end = b.start`) не пересекаются. В PostgreSQL то же
самое даёт оператор `&&` для диапазонов с границами `'[)'` (они используются по умолчанию):
«If the third argument is omitted, '[)' is assumed» ([Range Types](https://www.postgresql.org/docs/current/rangetypes.html)),
`&&` — «Do the ranges overlap, that is, have any elements in common?»
([Range Functions and Operators](https://www.postgresql.org/docs/current/functions-range.html)).

---

## PostgreSQL

### P1. Exclusion constraint (`EXCLUDE USING gist … WITH &&`)

**Как работает.** Ограничение гарантирует, что для любых двух строк хотя бы одно из сравнений
вернёт false или null ([Constraints 5.5.6](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION)).
Документация приводит прямой пример для бронирований:

```sql
CREATE TABLE reservation (
    during tsrange,
    EXCLUDE USING GIST (during WITH &&)
);
```

([Range Types, 8.17.10](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT)).
Элемент ограничения может быть выражением: `{ column_name | ( expression ) }`
([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)), то есть можно хранить
две колонки `timestamptz` и писать `EXCLUDE USING gist (tstzrange(starts_at, ends_at) WITH &&)`.
Нужна ли при этом неизменяемость (IMMUTABLE) выражения, на странице CREATE TABLE явно не сказано.
Альтернатива — хранить колонку типа `tstzrange`.

**`btree_gist` нужен только при комбинации со скалярной колонкой** (например, `owner_id WITH =`):
«You can use the btree_gist extension to define exclusion constraints on plain scalar data types»
([Range Types](https://www.postgresql.org/docs/current/rangetypes.html)). Владелец в проекте один,
поэтому для ограничения только по диапазону расширение не требуется. Если оно понадобится, оно
«trusted», то есть его может установить не суперпользователь с правом `CREATE` в базе
([btree_gist](https://www.postgresql.org/docs/current/btree-gist.html)).

**Надёжность.** Проверку выполняет СУБД при вставке/обновлении, независимо от кода приложения и
уровня изоляции. Вставка в обход приложения (сидер, ручной SQL) тоже проверяется.
Ограничение по выражению с `WHERE (predicate)` создаёт частичный индекс, поэтому можно, например,
исключить отменённые Встречи из проверки ([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)).

**Миграции Laravel.** В Schema Builder нет метода для `EXCLUDE` и нет типа колонки для диапазонов
(в `Blueprint` 13.45.0 есть `timestampTz`, `rawIndex`, но нет `exclude`/`tstzrange`; в документации
[Migrations](https://laravel.com/docs/13.x/migrations) такие методы не описаны). Нужен сырой SQL через
`DB::statement(...)` в миграции. Миграции по умолчанию выполняются в транзакции
(`public $withinTransaction = true` в `Illuminate\Database\Migrations\Migration`), DDL в PostgreSQL
транзакционный. Такой SQL не выполнится на SQLite, поэтому миграцию придётся ветвить по драйверу,
если тесты остаются на SQLite.

**Ошибка в коде.** SQLSTATE `23P01` `exclusion_violation`
([Error Codes](https://www.postgresql.org/docs/current/errcodes-appendix.html)), текст
`conflicting key value violates exclusion constraint "…"`. Laravel превращает в
`UniqueConstraintViolationException` только `23505` (`PostgresConnection::isUniqueConstraintError`),
поэтому прилетит обычный `Illuminate\Database\QueryException`. Код доступен через `$e->getCode()`
(строка `'23P01'`, его копирует конструктор `QueryException` из `PDOException`) или `$e->errorInfo[0]`.
Повтор через `DB::transaction(..., attempts: N)` для `23P01` не срабатывает: `ConcurrencyErrorDetector`
распознаёт только `40001` и сообщения о дедлоках/блокировках.

`ON CONFLICT` здесь ограничен: «exclusion constraints are not supported as arbiters with
ON CONFLICT DO SELECT/UPDATE» ([INSERT](https://www.postgresql.org/docs/current/sql-insert.html)).

**Тест на гонку (Pest).** Детерминированно, без параллелизма: вставить Встречу, затем пересекающуюся
и ожидать `QueryException` с кодом `23P01`, отдельно проверить, что примыкающая вставка проходит.
Ограничение срабатывает и в одной транзакции, поэтому совместимо с `RefreshDatabase`.
Требует PostgreSQL в тестах, а сейчас тесты на SQLite `:memory:`.

### P2. `SELECT … FOR UPDATE` (pessimistic locking)

**Как работает.** `FOR UPDATE` блокирует возвращённые строки до конца транзакции; конкурирующий
`SELECT FOR UPDATE` ждёт ([Explicit Locking 13.3.2](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS)).
Ещё не существующие строки не блокируются (см. выше), поэтому для защиты от пересечений блокируют
заранее существующую «родительскую» строку, через которую проходят все Бронирования, например
строку Владельца или календаря, и уже под этой блокировкой выполняют check-then-insert.
Блокировка с агрегатом (`count(*) … FOR UPDATE`) запрещена
([SELECT](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE)).

**Laravel.** `->lockForUpdate()` / `->sharedLock()`, документация рекомендует оборачивать в транзакцию
([Queries: Pessimistic Locking](https://laravel.com/docs/13.x/queries#pessimistic-locking)).
В `PostgresGrammar::compileLock` это `for update` / `for share`.
**В SQLite `SQLiteGrammar::compileLock` возвращает пустую строку**, то есть `lockForUpdate()`
на SQLite молча ничего не делает.

**Надёжность.** Гарантия держится на дисциплине кода: защищены только пути, которые берут ту же
блокировку. Прямая вставка в обход сервиса не проверяется. Все Бронирования сериализуются на одной
строке, но при одном Владельце и небольшой нагрузке это ожидаемое поведение.
Дедлоки PostgreSQL обнаруживает и откатывает одну из транзакций
([Explicit Locking 13.3.4](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-DEADLOCKS)).

**Миграции.** Ничего специального не нужно (кроме существования «родительской» строки).

**Ошибка в коде.** Конфликт обнаруживает приложение (проверка под блокировкой нашла пересечение),
поэтому исключение — своё, доменное. Ошибки СУБД возможны только при дедлоке (`40P01`, распознаётся
`ConcurrencyErrorDetector` по тексту `deadlock detected` и повторяется `DB::transaction(..., attempts: N)`)
или с `NOWAIT` (`55P03` `lock_not_available`, обычный `QueryException`).

**Тест на гонку.** Блокировка в PostgreSQL заставляет второй запрос ждать, поэтому в одном PHP-процессе
две транзакции не переплести (второй запрос заблокирует процесс). Нужен настоящий параллелизм:
отдельные процессы, например `Concurrency::run([...])` (драйвер `process` запускает каждое замыкание
в отдельном PHP-процессе через скрытую Artisan-команду, [Concurrency](https://laravel.com/docs/13.x/concurrency)),
или параллельные HTTP-запросы. Каждый процесс открывает своё подключение, поэтому данные должны быть
закоммичены: `RefreshDatabase` оборачивает тест в транзакцию ([Database Testing](https://laravel.com/docs/13.x/database-testing)),
и дочерние процессы её данных не увидят. Подходят `DatabaseMigrations` / `DatabaseTruncation`.
Такой тест недетерминирован: гонка может не воспроизвестись при каждом прогоне.

### P3. Advisory locks (`pg_advisory_xact_lock`)

**Как работает.** Блокировка по числовому ключу со смыслом, заданным приложением: «the system does not
enforce their use — it is up to the application to use them correctly». Блокировка уровня транзакции
снимается автоматически в конце транзакции, уровня сессии — только явно или при закрытии сессии,
причём сессионная блокировка не откатывается вместе с транзакцией
([Explicit Locking 13.3.5](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS)).

**Laravel.** Отдельного API нет, вызывается через `DB::statement('select pg_advisory_xact_lock(?)', [$key])`
внутри `DB::transaction`. Отличие от P2: не нужна «родительская» строка; ключом может быть,
например, константа или номер дня.

**Надёжность.** Как у P2: защищены только пути, которые берут тот же ключ. Сессионную блокировку
легко «потерять» (она переживает откат транзакции и держится до конца сессии), поэтому для
Бронирования подходит транзакционная (`pg_advisory_xact_lock`).

**Миграции.** Не нужны.

**Ошибка в коде.** Как в P2: конфликт — доменное исключение приложения; `pg_try_advisory_xact_lock`
вместо ожидания возвращает `false`.

**Тест на гонку.** Как в P2: нужны отдельные процессы и закоммиченные данные.

### P4. Уровень изоляции SERIALIZABLE

**Как работает.** «This isolation level works exactly the same as Repeatable Read except that it also
monitors for conditions which could make execution … inconsistent with all possible serial … executions»
([Transaction Isolation 13.2.3](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-SERIALIZABLE)).
Пример в документации — write skew «прочитал → вставил на основе прочитанного», то есть ровно
check-then-insert; одна из транзакций будет откатена с SQLSTATE `40001`. Уровень по умолчанию —
Read Committed. Гарантия распространяется только на транзакции, которые тоже идут в SERIALIZABLE.
Возможны ложные срабатывания; последовательное сканирование берёт предикатную блокировку на всю
таблицу и увеличивает их число, документация советует индексы и короткие транзакции.

**Laravel.** `DB::transaction` не принимает уровень изоляции. Варианты: ключ `isolation_level`
в конфиге pgsql-подключения (`PostgresConnector` выполняет `set session characteristics as transaction
isolation level …`, то есть для всех транзакций подключения) или `DB::statement('SET TRANSACTION
ISOLATION LEVEL SERIALIZABLE')` первой командой в транзакции. Повторы: `DB::transaction($cb, attempts: N)`
повторяет транзакцию при `40001` (`ConcurrencyErrorDetector`), но только на внешнем уровне.
На вложенном уровне (например, внутри транзакции `RefreshDatabase`) Laravel выбрасывает
`Illuminate\Database\DeadlockException` без повтора (`ManagesTransactions::handleTransactionException`).

**Надёжность.** Корректность обеспечивает СУБД, но при условии, что все пишущие транзакции в
SERIALIZABLE и приложение повторяет откаченные. Конфликт не отличается от «слот занят» на уровне
ошибки: после повтора приложение само видит пересечение.

**Миграции.** Не нужны (полезен индекс по времени начала/окончания, чтобы уменьшить ложные срабатывания).

**Ошибка в коде.** После исчерпания попыток — `QueryException` с кодом `40001`
(`could not serialize access …`); во вложенной транзакции — `DeadlockException`. Конфликт слота
после успешного повтора — доменное исключение приложения.

**Тест на гонку.** Детерминированно в одном процессе через два подключения возможен: предикатные
блокировки не блокируют («these locks do not cause any blocking»), поэтому можно переплести
A: BEGIN+SELECT, B: BEGIN+SELECT, A: INSERT+COMMIT, B: INSERT+COMMIT → ожидать `40001` у B.
Для двух подключений нужно второе имя подключения в конфиге и закоммиченная схема (без `RefreshDatabase`).

---

## SQLite

### S1. Блокировка БД на запись и `BEGIN IMMEDIATE`

**Как работает.** SQLite допускает одну пишущую транзакцию одновременно: «only one simultaneous write
transaction» ([Transaction](https://www.sqlite.org/lang_transaction.html)). Транзакции между разными
подключениями сериализуемы: «SQLite implements serializable transactions by actually serializing the writes»
([Isolation](https://www.sqlite.org/isolation.html)). Режимы:

- `DEFERRED` (по умолчанию) — транзакция начинается при первом обращении; при попытке повысить чтение
  до записи, когда другое подключение уже пишет или записало, оператор падает с `SQLITE_BUSY`
  (в WAL — `SQLITE_BUSY_SNAPSHOT`). Busy handler в этой ситуации может не вызываться, чтобы избежать
  дедлока ([sqlite3_busy_handler](https://www.sqlite.org/c3ref/busy_handler.html)).
- `IMMEDIATE` — пишущая транзакция начинается сразу; «If the BEGIN IMMEDIATE operation succeeds, then
  no subsequent operations in that transaction will ever fail with an SQLITE_BUSY error»
  ([Isolation](https://www.sqlite.org/isolation.html)). Ожидание на `BEGIN IMMEDIATE` управляется
  `busy_timeout` ([sqlite3_busy_timeout](https://www.sqlite.org/c3ref/busy_timeout.html)).
- `EXCLUSIVE` в WAL совпадает с `IMMEDIATE`.

Следствие: check-then-insert внутри `BEGIN IMMEDIATE` атомарен, Бронирования выполняются строго по
очереди, второй запрос ждёт до `busy_timeout`. В `DEFERRED` двойного Бронирования тоже не будет, но
второй запрос падает с «database is locked» вместо ожидания.

**Laravel.** Ключ `transaction_mode` SQLite-подключения: на PHP ≥ 8.4 `SQLiteConnection` выполняет
`BEGIN {mode} TRANSACTION` (сейчас в `config/database.php` стоит `'DEFERRED'`). Режим действует для
всех транзакций подключения. `busy_timeout` и `journal_mode` задаются там же (`SQLiteConnector`
выполняет `pragma busy_timeout = …`). `lockForUpdate()` на SQLite игнорируется (см. P2).

**Проверка в этом окружении** (PHP 8.5.12, PDO SQLite 3.45.2, файл БД, два PDO-подключения,
`busy_timeout = 0`), сделано скриптом вне репозитория:

| Сценарий | Результат |
|---|---|
| A: `BEGIN IMMEDIATE`; B: `BEGIN IMMEDIATE` | B: `SQLSTATE[HY000]: General error: 5 database is locked` |
| rollback journal, A и B в `DEFERRED` читают, A вставляет и коммитит | `COMMIT` у A и `INSERT` у B: `database is locked`, строк 0 |
| WAL, A и B в `DEFERRED` читают, A вставляет и коммитит, B вставляет | B: `database is locked` |

**Надёжность.** Защищены только операции внутри `IMMEDIATE`-транзакции, но SQLite сериализует любые
записи, а проверка пересечения внутри такой транзакции видит все закоммиченные данные. Вся запись в БД
однопоточна; для одного Владельца это не ограничение по смыслу, но влияет на сессии/кэш/очереди,
которые в `.env.example` тоже хранятся в БД (`SESSION_DRIVER=database`, `CACHE_STORE=database`,
`QUEUE_CONNECTION=database`).

**Миграции.** Не нужны.

**Ошибка в коде.** Занятость БД — `QueryException`, `getCode() === 'HY000'`, `errorInfo[1] === 5`,
текст `database is locked`. Её распознаёт `ConcurrencyErrorDetector` (строки `database is locked`,
`The database file is locked`), и `DB::transaction(..., attempts: N)` повторяет транзакцию.
Конфликт слота — доменное исключение приложения.

**Тест на гонку.** Тесты используют `:memory:`, а «opening two database connections each with the
filename ":memory:" will create two independent in-memory databases»
([In-Memory Databases](https://www.sqlite.org/inmemorydb.html)), поэтому два подключения в `:memory:`
не видят друг друга. Нужен файл БД (или `file::memory:?cache=shared` в одном процессе; shared cache
даёт `SQLITE_LOCKED` вместо `SQLITE_BUSY`). Детерминированный вариант — два подключения с
`busy_timeout = 0` в одном процессе, как в таблице выше. Недетерминированный — `Concurrency::run`
с файлом БД и `DatabaseMigrations` / `DatabaseTruncation`.

### S2. Триггер `BEFORE INSERT … RAISE(ABORT)` (аналог exclusion constraint)

Не упомянут в Issue, но это ближайший к P1 механизм в SQLite: декларативных exclusion constraints
в SQLite нет. `RAISE(ABORT, msg)` прерывает запрос и возвращает `SQLITE_CONSTRAINT` с указанным
сообщением ([CREATE TRIGGER, 6](https://www.sqlite.org/lang_createtrigger.html#the_raise_function)).
Поскольку записи сериализованы (S1), проверка в триггере видит все закоммиченные строки и
выполняется атомарно со вставкой.

Проверено (та же среда): триггер с условием `EXISTS (SELECT 1 FROM m WHERE s < NEW.e AND NEW.s < e)`
пропускает примыкающую Встречу и отклоняет пересекающуюся с
`SQLSTATE[23000]: Integrity constraint violation: 19 meeting_overlap`. Laravel не считает это
unique-нарушением (регулярное выражение в `SQLiteConnection::isUniqueConstraintError` ищет
`UNIQUE constraint failed`), поэтому прилетает `QueryException` с `getCode() === '23000'`;
отличать от других нарушений целостности придётся по тексту сообщения.
Миграция — сырой SQL через `DB::statement`. Тест детерминированный, как для P1, работает и на `:memory:`.

---

## Хранение в памяти

**Как работает.** PHP-приложение Laravel обычно обслуживается несколькими процессами
(PHP-FPM, встроенный сервер с `PHP_CLI_SERVER_WORKERS`, который «fork multiple workers»,
[PHP built-in web server](https://www.php.net/manual/en/features.commandline.webserver.php)), и
обычные PHP-переменные не переживают запрос и не разделяются между процессами. Без постоянного worker-режима
(например, Octane) или внешнего хранилища «память» как хранилище Встреч на практике означает
один процесс. `Cache::lock` с драйвером `array` защищает только внутри процесса; атомарные
блокировки между серверами требуют общего драйвера (`database`, `redis`, `memcached`, `dynamodb`, `file`)
([Cache: Atomic Locks](https://laravel.com/docs/13.x/cache#atomic-locks)).

**Надёжность.** Данные теряются при перезапуске; при нескольких процессах гарантия отсутствует.
**Миграции.** Не нужны. **Ошибка.** Только доменное исключение приложения.
**Тест.** Гонку нельзя воспроизвести в одном PHP-процессе без асинхронности; тесты проверяют
только последовательную логику.

---

## Дополнительно: прикладной мьютекс `Cache::lock`

`Cache::lock('booking', 10)->block(5, fn () => …)` при `CACHE_STORE=database` (значение в `.env.example`)
работает между процессами через ту же БД; при неудаче ожидания выбрасывается
`Illuminate\Contracts\Cache\LockTimeoutException` ([Cache: Atomic Locks](https://laravel.com/docs/13.x/cache#atomic-locks)).
Свойства как у P3 (защищены только пути, которые берут блокировку), но не зависит от СУБД. Блокировка
имеет TTL: если Бронирование длится дольше, защита пропадает.

---

## Сводная таблица

| Вариант | Кто гарантирует | Работает на | Laravel-поддержка | Исключение при конфликте | Детерминированный тест |
|---|---|---|---|---|---|
| P1 EXCLUDE `&&` | СУБД, для любой записи | PostgreSQL | только `DB::statement` в миграции | `QueryException`, код `23P01` | да, даже с `RefreshDatabase` |
| P2 `FOR UPDATE` родительской строки | код приложения | PostgreSQL (на SQLite no-op) | `lockForUpdate()` | доменное; `40P01` при дедлоке | нет, нужны процессы |
| P3 advisory lock | код приложения | PostgreSQL | `DB::statement` | доменное | нет, нужны процессы |
| P4 SERIALIZABLE | СУБД, если все транзакции SERIALIZABLE | PostgreSQL | `isolation_level` / `SET TRANSACTION`, `attempts` | `QueryException` `40001` или `DeadlockException` | да, два подключения, без `RefreshDatabase` |
| S1 `BEGIN IMMEDIATE` | СУБД сериализует запись | SQLite | `transaction_mode`, `busy_timeout` | доменное; `HY000`/5 при таймауте | да, два подключения к файлу |
| S2 триггер `RAISE` | СУБД, для любой вставки | SQLite | только `DB::statement` | `QueryException`, код `23000` + текст | да, и на `:memory:` |
| Память | один процесс | — | — | доменное | нет |

## Открытые вопросы для решения (не решены здесь)

- Какая СУБД целевая для production и для тестов: README называет PostgreSQL, `.env.example` и
  `phpunit.xml` используют SQLite. От этого зависит, применимы ли P1–P4 и можно ли проверять их в CI.
- Если СУБД в разработке и в production разные, нужна ли защита на обеих (например, P1 + S2 с
  ветвлением миграции по драйверу) или достаточно одной.
- Нужны ли статусы Встреч (например, отмена), чтобы предикат ограничения/триггера учитывал только
  активные Встречи.

## Источники

- PostgreSQL 19: [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html),
  [Range Types](https://www.postgresql.org/docs/current/rangetypes.html),
  [Range Operators](https://www.postgresql.org/docs/current/functions-range.html),
  [CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html),
  [INSERT](https://www.postgresql.org/docs/current/sql-insert.html),
  [SELECT](https://www.postgresql.org/docs/current/sql-select.html),
  [Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html),
  [Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html),
  [Error Codes](https://www.postgresql.org/docs/current/errcodes-appendix.html),
  [btree_gist](https://www.postgresql.org/docs/current/btree-gist.html).
- SQLite: [Transaction](https://www.sqlite.org/lang_transaction.html),
  [Isolation](https://www.sqlite.org/isolation.html),
  [Result Codes](https://www.sqlite.org/rescode.html),
  [busy_timeout](https://www.sqlite.org/c3ref/busy_timeout.html),
  [busy_handler](https://www.sqlite.org/c3ref/busy_handler.html),
  [In-Memory Databases](https://www.sqlite.org/inmemorydb.html),
  [CREATE TRIGGER](https://www.sqlite.org/lang_createtrigger.html).
- Laravel 13.x: [Database](https://laravel.com/docs/13.x/database),
  [Queries](https://laravel.com/docs/13.x/queries),
  [Migrations](https://laravel.com/docs/13.x/migrations),
  [Database Testing](https://laravel.com/docs/13.x/database-testing),
  [Concurrency](https://laravel.com/docs/13.x/concurrency),
  [Cache](https://laravel.com/docs/13.x/cache).
- Исходники Laravel 13.45.0 (`backend/vendor/laravel/framework/src/Illuminate/Database/`):
  `Connection.php`, `PostgresConnection.php`, `SQLiteConnection.php`, `QueryException.php`,
  `ConcurrencyErrorDetector.php`, `Concerns/ManagesTransactions.php`,
  `Connectors/PostgresConnector.php`, `Connectors/SQLiteConnector.php`,
  `Query/Grammars/SQLiteGrammar.php`, `Query/Grammars/PostgresGrammar.php`,
  `Migrations/Migration.php`, `Schema/Blueprint.php`;
  `Foundation/Testing/RefreshDatabase.php`.
- [PHP: Built-in web server](https://www.php.net/manual/en/features.commandline.webserver.php).
