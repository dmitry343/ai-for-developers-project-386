import { expect, test, type Page } from '@playwright/test'

// The catalog shows the demo meeting types that `php artisan e2e:prepare` seeds (decision #24):
// creating meeting types through the API arrives with the owner section. Other types may exist,
// so the assertions only require these two to be present.

const catalogCard = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) })

const expectDemoMeetingTypes = async (page: Page) => {
  const intro = catalogCard(page, 'Знакомство')
  await expect(intro).toContainText('30 мин')
  await expect(intro).toContainText('Короткий звонок, чтобы познакомиться и обсудить задачу')

  const consultation = catalogCard(page, 'Консультация')
  await expect(consultation).toContainText('1 ч')
  await expect(consultation).toContainText('Подробный разбор вашего вопроса')
}

test('Гость с главной попадает в каталог и видит демо-Типы встреч', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Записаться' }).first().click()

  await expect(page).toHaveURL('/book')
  await expect(page.getByRole('heading', { level: 1, name: 'Выберите тип встречи' })).toBeVisible()
  await expectDemoMeetingTypes(page)
})

test('при ошибке загрузки каталога Гость видит сообщение и загружает его снова кнопкой «Повторить»', async ({
  page,
}) => {
  // The only stubbed response of the suite: the backend cannot be made to fail on demand.
  await page.route('**/api/meeting-types', (route) =>
    route.fulfill({
      status: 500,
      json: { code: 'internal_error', message: 'Внутренняя ошибка сервера.' },
    }),
  )
  await page.goto('/book')

  await expect(page.getByText('Не удалось загрузить типы встреч')).toBeVisible()
  await expect(catalogCard(page, 'Знакомство')).toHaveCount(0)

  await page.unroute('**/api/meeting-types')
  await page.getByRole('button', { name: 'Повторить' }).click()

  await expectDemoMeetingTypes(page)
  await expect(page.getByText('Не удалось загрузить типы встреч')).toHaveCount(0)
})

test('каталог открывается по прямой ссылке и переживает перезагрузку', async ({ page }) => {
  await page.goto('/book')
  await expectDemoMeetingTypes(page)

  await page.reload()
  await expectDemoMeetingTypes(page)
})

test('на неизвестной странице Гость видит «Страница не найдена» и ссылку в каталог', async ({
  page,
}) => {
  for (const load of [() => page.goto('/no-such-page/nested'), () => page.reload()]) {
    await load()
    await expect(page.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible()
  }

  await page.getByRole('link', { name: 'Перейти в каталог' }).click()
  await expect(page).toHaveURL('/book')
  await expectDemoMeetingTypes(page)
})
