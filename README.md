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
5. Запись появляется в списке встреч владельца, а занятое время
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
- Frontend: Nuxt 4.7.1
- Database: PostgreSQL

## Установка

<!-- Опишите установку: клонирование, зависимости, переменные окружения -->

```bash
git clone https://github.com/dmitry343/ai-for-developers-project-386.git
cd ai-for-developers-project-386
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

SDK генерируется [Hey API](https://heyapi.dev) с клиентом `@hey-api/client-ofetch`. Для загрузки данных
при SSR вызовы SDK оборачиваются в `useAsyncData`:

```ts
const { data } = await useAsyncData('health', async () => (await getHealth({ throwOnError: true })).data)
```

Адрес backend для SDK задаётся переменной `NUXT_PUBLIC_API_BASE` (по умолчанию `http://localhost:8000`).

Проверка типов frontend, включая сгенерированный SDK:

```bash
npm run typecheck --prefix frontend
```

## Использование

<!-- Добавьте примеры запуска и запись asciinema — именно это смотрит работодатель -->

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
