import { expect, type APIRequestContext } from '@playwright/test'

// Test data through the real API: the backend runs on real time and the database lives for the whole run, so
// every test creates a meeting type of its own with a unique id (and books with a unique guest name).

export interface MeetingType {
  id: string
  name: string
  description: string | null
  durationMinutes: number
}

export interface Meeting {
  id: string
  meetingType: { id: string; name: string }
  start: string
  end: string
  guestName: string
  guestEmail: string
  guestComment: string | null
}

let sequence = 0

/** A string unique within the run and across runs on one database: `<prefix>-<time>-<n>`. */
export const unique = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${++sequence}`

/** Creates a meeting type with a unique id by `createMeetingType`. */
export const createMeetingType = async (
  request: APIRequestContext,
  fields: Partial<Omit<MeetingType, 'id'>> & { idPrefix?: string } = {},
): Promise<MeetingType> => {
  const { idPrefix = 'e2e', ...rest } = fields
  const response = await request.post('/api/meeting-types', {
    data: {
      id: unique(idPrefix),
      name: rest.name ?? 'Тестовый звонок',
      durationMinutes: rest.durationMinutes ?? 30,
      ...(rest.description ? { description: rest.description } : {}),
    },
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()) as MeetingType
}

/** The free slots of a meeting type right now. */
export const freeSlotsOf = async (request: APIRequestContext, id: string): Promise<string[]> => {
  const response = await request.get(`/api/meeting-types/${id}/slots`)
  expect(response.status()).toBe(200)
  return ((await response.json()) as { slots: string[] }).slots
}

/** Books a meeting by `createMeeting`. */
export const bookMeeting = async (
  request: APIRequestContext,
  meetingTypeId: string,
  fields: { start: string; guestName: string; guestEmail?: string; guestComment?: string },
): Promise<Meeting> => {
  const response = await request.post(`/api/meeting-types/${meetingTypeId}/meetings`, {
    data: { guestEmail: 'guest@example.com', ...fields },
  })
  expect(response.status(), await response.text()).toBe(201)
  return (await response.json()) as Meeting
}
