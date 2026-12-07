# Исследование: переключатель Часового пояса Гостя и тесты в разных поясах

Issue: [#26](https://github.com/dmitry343/ai-for-developers-project-386/issues/26) (родитель — #6, блокирует #21, #23).
Дата: 2026-12-07. Документ содержит только факты и сравнение вариантов; решение не выбрано.

## Вопрос

Как сделать выбор Часового пояса Гостя на странице Бронирования и как его тестировать:
как устроены переключатели у Cal.com, Calendly, Google Calendar; что умеет браузер (`Intl`);
какие готовые компоненты есть для Nuxt/Vue; где хранить выбор (localStorage или cookie) с учётом SSR
в Nuxt 4; как тестировать в Playwright и Vitest.

Контекст из [#10](https://github.com/dmitry343/ai-for-developers-project-386/issues/10): API отдаёт
слоты моментами ISO 8601 со смещением Часового пояса Владельца, клиент группирует их по дням в Часовом
поясе Гостя, блок выбора времени рендерится только на клиенте.

## Исходное состояние проекта

| Факт | Где |
|---|---|
| Nuxt `^4.7.1`, Vue `^3.5.46`; UI-библиотек нет | `frontend/package.json` |
| Playwright `1.65.1`, только проект `chromium`; `timezoneId` и `locale` не заданы | `frontend/playwright.config.ts` |
| E2E-тесты идут против production-сборки с SSR (`node .output/server/index.mjs`) | `frontend/playwright.config.ts` |
| Vitest не установлен; ADR 0001 откладывает его «когда на клиенте появится собственная логика (например, расчёт слотов)» | `docs/adr/0001-playwright-e2e-for-frontend.md` |
| Локально: Node 24.14.0 (ICU 78.2, tzdata 2025c), Chromium из Playwright 159.0.8154.6 | `node -p process.versions`, `browser.version()` |

Строки «проверено локально» ниже — результаты запуска кода в этих Node и Chromium (скрипты в репозиторий
не добавлялись).

---

## 1. Как устроены переключатели у продуктов

### Cal.com (исходный код открыт, плюс живая страница)

- **Компонент.** Поверх React-пакета `react-timezone-select` (обёртка над `react-select`) —
  [`TimezoneSelectComponent.tsx`](https://github.com/calcom/cal.com/blob/main/packages/features/timezone/components/TimezoneSelectComponent.tsx).
  Это комбобокс с вводом текста (поиск), `data-testid="timezone-select"`.
- **Подпись варианта.** `formatOptionLabel` выводит IANA-идентификатор с пробелами вместо `_`
  (`option.value.replace(/_/g, " ")`); `handleOptionLabel` добавляет смещение вида `GMT+3`
  ([`packages/lib/timezone.ts`](https://github.com/calcom/cal.com/blob/main/packages/lib/timezone.ts)).
- **Поиск по городам и «человеческим» названиям.** К списку добавляются города (через tRPC
  `timezones.cityTimezones`) и ручной список синонимов: «Eastern Time - US & Canada», «India Standard Time»,
  «Brazil Time» и т. п.
  ([`apps/web/modules/timezone/components/TimezoneSelect.tsx`](https://github.com/calcom/cal.com/blob/main/apps/web/modules/timezone/components/TimezoneSelect.tsx)).
- **Исключения.** Часть IANA-зон отфильтрована из-за багов зависимостей (`spacetime`, `timezone-soft`)
  ([`isProblematicTimezone.ts`](https://github.com/calcom/cal.com/blob/main/packages/lib/isProblematicTimezone.ts));
  несколько идентификаторов с неправильным регистром исправляются вручную (`America/Port_Of_Spain` →
  `America/Port_of_Spain` и др.) в `TimezoneSelectComponent.tsx`.
- **По умолчанию.** `dayjs.tz.guess()`; если он вернул `Etc/Unknown` — `Europe/London`
  ([`timezoneConstants.ts`](https://github.com/calcom/cal.com/blob/main/packages/lib/timezoneConstants.ts)).
- **Запоминание.** Выбор Гостя хранится в `localStorage` под ключом `timeOption.preferredTimeZone`;
  при старте берётся оттуда, иначе — определённый браузером пояс
  ([`timePreferences.ts`](https://github.com/calcom/cal.com/blob/main/packages/features/bookings/lib/timePreferences.ts)).
  Пояс также можно передать query-параметром `cal.tz`, он приоритетнее предпочтения
  ([`getBookerTimezone.ts`](https://github.com/calcom/cal.com/blob/main/packages/features/bookings/Booker/utils/getBookerTimezone.ts)).
- **Живая страница** `cal.com/rick/get-rick-rolled`, открытая в Chromium с `timezoneId: 'Asia/Kolkata'`,
  `locale: 'ru-RU'` (проверено локально): под описанием встречи подпись `Asia/Kolkata`; рядом — переключатель
  12 ч / 24 ч. В раскрытом списке 418 вариантов (`role=option`), отсортированы по смещению, без групп,
  формат `Pacific/Honolulu` + `GMT-10`. Поиск «Mosc» находит `Europe/Moscow GMT+3`, поиск «Моск» — ничего
  (названия только латиницей). Интерфейс страницы при этом переведён на русский.

### Calendly (живая страница; официального help-центра по теме найти не удалось)

- **Живая страница** `calendly.com/calendly-demo` → «Dog Nail Trim & Wash» (проверено локально, тот же
  контекст `Asia/Kolkata`/`ru-RU`): блок «Time zone» под календарём с подписью
  «Pacific Time - US & Canada (07:11)», то есть название пояса и текущее время в нём. У этого события пояс
  заблокирован владельцем: «Available times locked to Pacific Time - US & Canada», и выпадающего списка нет.
  Рядом переключатель формата времени am/pm / 24h. Интерфейс остался английским, несмотря на `ru-RU`.
- **Незаблокированный режим** вживую посмотреть не удалось. По ответам в официальном сообществе Calendly
  (это не документация, а форум): пояс приглашённого определяется автоматически, его можно сменить в
  выпадающем списке на странице; владелец может включить «Lock the timezone» (рекомендуют для очных встреч);
  подтверждения приходят в поясе, который был выбран на странице
  ([Time Zone Troubleshooting Guide](https://community.calendly.com/how-do-i-40/time-zone-troubleshooting-guide-242),
  [Calendly book different timezone](https://community.calendly.com/how-do-i-40/calendly-book-different-timezone-1099)).
  Один тред утверждает, что определение идёт по IP, другие — по настройкам устройства; первичного
  источника нет.

### Google Calendar (страницы записи, appointment schedules)

- В справке есть только то, что владелец задаёт «date, time, and time zone of your appointments»
  ([Create an appointment schedule](https://support.google.com/calendar/answer/10729749?hl=en)).
  Как страница записи показывает пояс посетителю и можно ли его сменить, в справке
  ([Learn about appointment schedules](https://support.google.com/calendar/answer/11608416?hl=en)) не сказано.
  Публичной страницы для проверки вживую не нашлось. **Не подтверждено.**

### Сводка

| | Cal.com | Calendly |
|---|---|---|
| Список | полный (418 в Chromium), плоский, по смещению | не наблюдался (у примера заблокирован) |
| Поиск | да, по IANA-имени, городам и синонимам, только латиница | по форуму — выпадающий список |
| Подпись | `Europe/Moscow` + `GMT+3` | «Pacific Time - US & Canada (07:11)» |
| По умолчанию | пояс браузера; если неизвестен — `Europe/London` | по форуму — определяется автоматически |
| Запоминание | `localStorage`, плюс параметр `cal.tz` | неизвестно |
| Блокировка владельцем | — | есть («Lock the timezone») |

---

## 2. Возможности браузера

### Определение пояса: `Intl.DateTimeFormat().resolvedOptions().timeZone`

- Без опции `timeZone` возвращается пояс среды по умолчанию: «The default is the runtime's default time
  zone» ([MDN, resolvedOptions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/resolvedOptions)).
- В ECMA-262 операция `SystemTimeZoneIdentifier`: шаг 1 — «If the implementation only supports the UTC time
  zone, return "UTC"»; иначе — идентификатор текущего пояса хоста (IANA-имя или смещение); примечание
  рекомендует IANA-имя ([ECMA-262, Date](https://tc39.es/ecma262/multipage/numbers-and-dates.html)).
  То есть по спецификации значение — всегда строка, пустым или `undefined` оно быть не должно; при этом
  возможен `"UTC"` или смещение вроде `"+05:30"`.
- **Firefox `privacy.resistFingerprinting`.** Сначала подменял пояс на UTC
  ([Bug 1330890](https://bugzilla.mozilla.org/show_bug.cgi?id=1330890), Firefox 55). В Firefox 128 подмену
  сменили на `Atlantic/Reykjavik`, потому что антибот-защита некоторых сайтов ломалась на UTC:
  «Atlantic/Reykjavik stays on UTC during all the year, but it is less likely to be blocked than plan UTC»
  ([Bug 1835987](https://bugzilla.mozilla.org/show_bug.cgi?id=1835987)).
- **Tor Browser.** Исторически ставит UTC («In Tor Browser, to resist fingerprinting by content scripts, we
  set the timezone to UTC», Bug 1330890); в феврале 2024 в ветку `tor-browser-115.7.0esr-13.5-1` влит коммит «Bug 42397: change RFP-spoofed TZ to
  Atlantic/Reykjavik» ([tbb-commits](https://archive.torproject.org/websites/lists.torproject.org/pipermail/tbb-commits/2024-February/019093.html)).
- Следствие: у таких Гостей определится `Atlantic/Reykjavik` или `UTC` (смещение 0), а не реальный пояс;
  отличить подмену от настоящего пояса средствами `Intl` нельзя.
- **На сервере (SSR) пояс браузера неизвестен.** Это пояс процесса Node (`TZ`); пояс посетителя в
  HTTP-запросе стандартно не передаётся. Узнать его можно только на клиенте (или из cookie, которую клиент
  записал раньше).

### Список поясов: `Intl.supportedValuesOf('timeZone')`

- Baseline «Widely available», в браузерах с марта 2022; более 400 идентификаторов; без дублей,
  отсортированы лексикографически
  ([MDN, supportedValuesOf](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf)).
- По MDN, стандартизация Temporal требует возвращать первичный IANA-идентификатор (`Asia/Kolkata`, а не
  `Asia/Calcutta`). **Фактическое поведение отличается** (проверено локально): в Node 24 и Chromium 159
  список содержит 418 значений, в нём `Europe/Kiev` и `Asia/Calcutta`, но нет `Europe/Kyiv`, `Asia/Kolkata`
  и `UTC`.
- Причина — данные CLDR в V8/WebKit: proposal [Time Zone Canonicalization](https://github.com/tc39/proposal-canonical-tz)
  (Stage 3) фиксирует, что Firefox возвращает `Asia/Kolkata`, а Chrome, Safari и Node — `Asia/Calcutta`, и
  что в CLDR 13 устаревших ссылок всё ещё канонизируются к «старому» имени.
- Канонизация входа (проверено локально в Chromium): `timezoneId: 'Europe/Kyiv'` даёт
  `resolvedOptions().timeZone === 'Europe/Kiev'`, `'Asia/Kolkata'` → `'Asia/Calcutta'`. В Node 24
  `new Intl.DateTimeFormat('en', {timeZone: 'Asia/Calcutta'}).resolvedOptions().timeZone` — `Asia/Calcutta`.
  Следствие для селектора: значение, определённое браузером, может не совпасть буквально с элементом
  списка, если список собран из другого источника (например, в Firefox, или из файла tzdata); сравнивать
  строки идентификаторов ненадёжно — proposal по той же причине предлагает отдельное сравнение зон.
- Неизвестный идентификатор: `new Intl.DateTimeFormat('ru', {timeZone: 'Mars/Base'})` бросает
  `RangeError: Invalid time zone specified` (проверено локально в Node). Значение из `localStorage`/cookie
  стоит проверять перед использованием.
- Опция `timeZone` принимает и смещения (`"+01:00"`, `"-2359"`)
  ([MDN, DateTimeFormat()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat)).
- **Поиск по стране.** `new Intl.Locale('ru-RU').getTimeZones()` возвращает пояса региона (26 штук для
  RU в Chromium 159, проверено локально); без региона в локали — `undefined`. Baseline 2026, «Newly
  available» ([MDN, getTimeZones](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Locale/getTimeZones));
  входит в ECMA-402 13-го издания ([proposal-intl-locale-info](https://github.com/tc39/proposal-intl-locale-info), Stage 4).
  Обратного отображения «пояс → страна» в `Intl` нет.

### Локализованные названия: опция `timeZoneName`

Значения по MDN: `long`, `short`, `shortOffset` («GMT-8»), `longOffset` («GMT-08:00»), `shortGeneric`,
`longGeneric`; при отсутствии строки возможен откат к другому формату, например к названию города
([MDN, DateTimeFormat()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat)).
Название берётся через `formatToParts(...).find(p => p.type === 'timeZoneName')`.

Локаль `ru`, дата 2026-07-01 (проверено локально, Chromium 159 / Node 24):

| Пояс | `longGeneric` | `shortGeneric` Chromium | `shortGeneric` Node | `shortOffset` |
|---|---|---|---|---|
| Europe/Moscow | Москва, стандартное время | Moscow | Москва | GMT+3 |
| Europe/Kiev | Восточная Европа | Украина | — | GMT+3 |
| Europe/Berlin | Центральная Европа | Германия | — | GMT+2 |
| America/New_York | Восточная Америка | New York | Нью-Йорк | GMT-4 |
| Asia/Calcutta | Индия | Индия | — | GMT+5:30 |
| UTC | GMT+00:00 | GMT+0 | — | GMT+0 |

Наблюдения:

- В Chromium часть названий городов в `shortGeneric` не переведена («Moscow», «New York»), а Node с
  полным ICU даёт «Москва», «Нью-Йорк». Значит, одинаковый код может отрендерить разный текст на сервере
  (SSR в Node) и в браузере — риск рассинхронизации гидратации, если подпись рендерится на сервере.
- Для многих поясов `longGeneric` — название региона, а не города («Центральная Европа» сразу для
  Берлина, Парижа и др.), поэтому одних названий недостаточно, чтобы различить элементы полного списка.
- Смещение (`shortOffset`) зависит от даты: для America/New_York летом `GMT-4`, зимой `GMT-5`.
  Подпись со смещением, посчитанная на «сейчас», может отличаться от смещения в день слота
  (переход 2026-11-01 в America/New_York: 01:30 `GMT-4` → 01:30 `GMT-5`; в Europe/Berlin 2026-10-25:
  02:30 `GMT+2` → 02:30 `GMT+1`, проверено локально).
- В Node опции `timeStyle`/`dateStyle` нельзя комбинировать с `timeZoneName` (`TypeError: Invalid option`,
  проверено локально); нужно задавать `hour`, `minute` и т. п. по отдельности.

---

## 3. Готовые компоненты для Nuxt/Vue

| Вариант | Что это | Поиск | Группы | Длинный список | Готовый выбор пояса |
|---|---|---|---|---|---|
| Nuxt UI v4 (`@nuxt/ui` 4.13.1) `USelectMenu` | на Reka UI Combobox | `search-input` (вкл. по умолчанию), `filter-fields`, `ignore-filter` | массив массивов + `type: 'label'` | `virtualize` (4.1+), но «all groups are flattened into a single list» | нет |
| Reka UI `Combobox` | headless-примитивы | встроенная фильтрация по тексту, `ignoreFilter` + `useFilter` | `ComboboxGroup` + `ComboboxLabel` | `ComboboxVirtualizer`, но элементы «must be filtered manually» | нет |
| shadcn-vue `Combobox` | код копируется CLI (`shadcn-vue add combobox`), на Reka UI | да | да | `ComboboxViewport` со скроллом | есть **пример** «Timezone» с группами Americas/Europe/Asia-Pacific |
| PrimeVue 5 (`primevue` 5.0.6) `Select` | готовый компонент | `filter` | вложенные данные | `virtualScrollerOptions` (демо на 100K) | нет |
| `vue-timezone-select` 1.0.3 | отдельный пакет (Element Plus опционален, есть хук) | — | — | — | да; последний релиз 2022-07-27, ~52 загрузки в неделю, зависит от `spacetime`, `timezone-soft` |

Источники: [Nuxt UI SelectMenu](https://ui.nuxt.com/docs/components/select-menu),
[Reka UI Combobox](https://reka-ui.com/docs/components/combobox),
[shadcn-vue Combobox](https://www.shadcn-vue.com/docs/components/combobox),
[PrimeVue Select](https://primevue.dev/select/), npm registry
([vue-timezone-select](https://registry.npmjs.org/vue-timezone-select), [@nuxt/ui](https://registry.npmjs.org/@nuxt/ui),
[primevue](https://registry.npmjs.org/primevue)), [npm downloads API](https://api.npmjs.org/downloads/point/last-week/vue-timezone-select).
Версии и даты — по состоянию на 2026-12-07.

Ни одна из перечисленных UI-библиотек не даёт готового компонента выбора пояса; во всех случаях список
(`Intl.supportedValuesOf` или свой) и подписи (`Intl.DateTimeFormat`) собираются вручную. Cal.com
использует React-пакет `react-timezone-select`, у которого курированный короткий список («only 24 (ish)
are necessary»), подписи `(GMT+2:00) …`, учёт DST ([README](https://github.com/ndom91/react-timezone-select));
аналога для Vue с активной поддержкой не найдено. Любая из библиотек добавит в проект новую зависимость
(сейчас UI-библиотек нет).

Без библиотеки остаётся нативный `<select>` (с `<optgroup>` для групп) — без поиска по вводу.

---

## 4. Запоминание выбора: localStorage или cookie

| | `localStorage` | cookie (`useCookie`) |
|---|---|---|
| Доступ на сервере | нет: «localStorage doesn't exist on the server!» ([Nuxt, Hydration](https://nuxt.com/docs/4.x/guide/best-practices/hydration)) | да: «The ref is SSR-friendly and will work on both client and server» ([useCookie](https://nuxt.com/docs/4.x/api/composables/use-cookie)) |
| Срок жизни | без срока; в приватном режиме очищается при закрытии последней приватной вкладки ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)) | без `maxAge`/`expires` — сессионная; с `maxAge` — до срока |
| Ошибки | `SecurityError`, если браузер запрещает хранение (в т. ч. при блокировке cookie) ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)) | `secure: true` без HTTPS «can lead to hydration errors» ([useCookie](https://nuxt.com/docs/4.x/api/composables/use-cookie)) |
| Передача | только в браузере | уходит с каждым запросом к сайту |
| Пример в индустрии | Cal.com, ключ `timeOption.preferredTimeZone` | — |

Связь с SSR и решением #10:

- Блок выбора времени по #10 рендерится только на клиенте (`<ClientOnly>` с `fallback`, контент
  слота вырезается из серверной сборки — [ClientOnly](https://nuxt.com/docs/4.x/api/components/client-only)).
  Если переключатель пояса тоже внутри `<ClientOnly>`, на сервере значение не нужно, и `localStorage`
  гидратацию не ломает.
- Если подпись пояса или переключатель рендерится на сервере: при первом визите сервер пояса не знает
  (cookie ещё нет), а в Node и Chromium одинаковые вызовы `Intl` дают разный текст (раздел 2) — оба пути
  ведут к расхождению серверного и клиентского HTML. Nuxt предлагает переносить браузерный код в
  `onMounted`, `<ClientOnly>` или читать предпочтение из cookie
  ([Hydration](https://nuxt.com/docs/4.x/guide/best-practices/hydration)).
- Сохранённый идентификатор может стать недействительным или поменять каноническое имя (раздел 2) — его
  стоит проверять `try { new Intl.DateTimeFormat(undefined, { timeZone }) }` перед применением.

---

## 5. Тестирование

### Playwright

- `timezoneId` и `locale` задаются в `use` конфига, через `test.use()` в файле или в `browser.newContext()`;
  «this only affects the browser timezone and locale, not the test runner timezone»; для раннера — переменная
  `TZ` ([Emulation](https://playwright.dev/docs/emulation)). По умолчанию — системный пояс, `locale` —
  `en-US` ([TestOptions](https://playwright.dev/docs/api/class-testoptions)).
- Проверено локально (Chromium 159): `timezoneId` влияет на `resolvedOptions().timeZone`,
  `Date#toString()`, `getTimezoneOffset()`; неизвестный идентификатор даёт ошибку
  `Invalid timezone ID: Mars/Base` при создании страницы.
- Несколько поясов в одном прогоне — через несколько `projects` с разными `use.timezoneId` или через
  `test.use()` в разных `describe`/файлах.
- **Время.** `page.clock.setFixedTime()` фиксирует `Date.now()`/`new Date()`, таймеры продолжают идти;
  `install()` должен вызываться до других методов часов
  ([Clock](https://playwright.dev/docs/clock)). Это подменяет время только в браузере; бэкенд, который
  считает окно слотов от «сейчас», это не затрагивает.

**Примеры перехода через полночь** (слоты Владельца в Europe/Moscow, проверено локально):

| Пояс Гостя | 2026-12-08 09:00+03:00 | 12:00+03:00 | 17:30+03:00 |
|---|---|---|---|
| Europe/Moscow | 8 дек., 09:00 | 8 дек., 12:00 | 8 дек., 17:30 |
| America/Los_Angeles | **7 дек.**, 22:00 | 8 дек., 01:00 | 8 дек., 06:30 |
| Pacific/Honolulu (−10) | **7 дек.**, 20:00 | **7 дек.**, 23:00 | 8 дек., 04:30 |
| Asia/Kolkata (+5:30) | 8 дек., 11:30 | 8 дек., 14:30 | 8 дек., 20:00 |
| Pacific/Kiritimati (+14) | 8 дек., 20:00 | 8 дек., 23:00 | **9 дек.**, 04:30 |

Один день Владельца может разойтись на два дня Гостя в обе стороны; кроме того, крайние дни окна у Гостя
могут оказаться неполными.

**Типовые источники нестабильности** (выведены из фактов выше):

1. Зависимость от текущей даты: окно слотов считается от «сейчас», а `page.clock` не влияет на бэкенд;
   ожидаемые даты, вычисленные в тесте, и данные сервера могут разойтись около полуночи.
2. Пояс раннера vs браузера: код теста, вычисляющий ожидаемые даты через `new Date()`, работает в поясе
   процесса Node, а не в `timezoneId` ([Emulation](https://playwright.dev/docs/emulation)). Сервер Nuxt в
   `webServer` тоже в системном поясе.
3. Переходы на летнее/зимнее время (даты выше) — слоты в эти дни меняют смещение.
4. Разные версии ICU/tzdata: канонические имена (`Kiev`/`Kyiv`), переводы названий и даже смещения
   зависят от версии браузера и Node (proposal-canonical-tz: тест может «сломаться» после обновления
   среды); сравнение с точной строкой подписи пояса хрупко.
5. Блок слотов рендерится только на клиенте — проверки надо делать auto-retrying assertions
   (`expect(locator).toHaveText()` и т. п.), а не разовым чтением DOM после загрузки.

### Vitest (сейчас не установлен)

- Для чистых функций Nuxt рекомендует отдельный Vitest-проект с `environment: 'node'`;
  `defineVitestProject` нужен только для тестов в окружении Nuxt; «Unit tests should not depend on Nuxt
  runtime features like auto-imports or composables» ([Nuxt, Testing](https://nuxt.com/docs/4.x/getting-started/testing)).
- `TZ`, заданный в `env`, в сетапе или в тесте, **не** меняет пояс в пулах `threads`/`vmThreads`: «Node.js
  applies `TZ` only when the main thread sets it». Работает: `TZ=… vitest`, конфиг, `globalSetup`, либо пул
  `forks`/`vmForks`, либо передача `timeZone` в `Intl.DateTimeFormat` вместо смены `TZ`
  ([Vitest, Common Errors](https://vitest.dev/guide/common-errors), [config env](https://vitest.dev/config/env)).
- Node поддерживает `TZ` с базовыми IANA-идентификаторами ([Node CLI, TZ](https://nodejs.org/api/cli.html#tz));
  локально в Node 24 присваивание `process.env.TZ` в главном потоке во время работы меняет пояс `Date`.
- Если функция группировки принимает пояс параметром и внутри использует только
  `Intl.DateTimeFormat({ timeZone })`, тестам не нужно менять `TZ` процесса — пояс передаётся аргументом.
  Ключ дня можно получить, например, через `en-CA` (формат `YYYY-MM-DD`: `2026-12-07T23:30+03:00` в
  Asia/Kolkata → `2026-12-08`, проверено локально) или через `formatToParts`.

---

## Сравнение вариантов (без выбора)

### Список поясов

| Вариант | Плюсы | Минусы |
|---|---|---|
| Полный `Intl.supportedValuesOf` (418) | без зависимостей, совпадает с тем, что понимает браузер | длинный; нужен поиск; устаревшие имена (`Europe/Kiev`) в V8; набор и имена зависят от браузера |
| Курированный короткий список (как `react-timezone-select`) | проще выбирать | определённый браузером пояс может не попасть в список; список нужно поддерживать |
| Полный список + группировка (по региону из префикса IANA или по смещению) | структура | при `virtualize` в Nuxt UI группы схлопываются |

### Подпись

| Вариант | Пример (ru) | Замечание |
|---|---|---|
| IANA-имя + смещение (как Cal.com) | `Europe/Moscow GMT+3` | латиница; поиск по-русски не работает без синонимов |
| `longGeneric` | «Москва, стандартное время», «Центральная Европа» | неоднозначно для разных зон одного региона |
| Город (из IANA-имени или `shortGeneric`) | «Moscow»/«Москва» | перевод различается в Node и Chromium |
| Название + текущее время (как Calendly) | «Pacific Time - US & Canada (07:11)» | время меняется, нужен пересчёт |

### Хранение

| Вариант | Совместим с `<ClientOnly>`-блоком | Сервер знает пояс |
|---|---|---|
| Без хранения (всегда пояс браузера) | да | нет |
| `localStorage` | да | нет |
| cookie (`useCookie`) | да | со второго визита |
| query-параметр (как `cal.tz`) | да | да, если передан |

## Открытые вопросы

- Как Calendly и Google Calendar показывают полный список и подписи без блокировки — первичного
  источника не найдено.
- Поведение `Intl` в Safari/WebKit и Firefox локально не проверялось (проект тестирует только Chromium).
