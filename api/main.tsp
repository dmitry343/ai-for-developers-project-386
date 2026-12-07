import "@typespec/http";
import "@typespec/openapi";

using Http;
using OpenAPI;

/** API of the call calendar: the owner publishes meeting types, guests book free slots. */
@service(#{ title: "Call Calendar API" })
@server("/", "Same origin as the SPA: every path starts with /api")
namespace CallCalendar;

/** Application status reported by the health check. */
enum HealthStatus {
  ok: "ok",
}

/** Health check result. */
@example(#{ status: HealthStatus.ok })
model Health {
  /** Always `ok` while the application can serve requests. */
  @example(HealthStatus.ok)
  status: HealthStatus;
}

@route("/api/health")
@tag("System")
interface System {
  /** Reports that the backend is up. */
  @get
  @operationId("getHealth")
  @opExample(#{
    returnType: #{ statusCode: 200, body: #{ status: HealthStatus.ok } },
  })
  health(): {
    @statusCode statusCode: 200;
    @body body: Health;
  };
}

/** Machine-readable reason of a failed request; clients choose their own text by it. */
enum ErrorCode {
  /** Request fields are invalid; `errors` lists the messages per field. */
  validation_failed: "validation_failed",

  /** Unknown meeting type or unknown path under `/api`. */
  not_found: "not_found",

  /** The path exists but does not support the method; the `Allow` header lists the supported ones. */
  method_not_allowed: "method_not_allowed",

  /** The requested start is not among the current free slots. */
  slot_unavailable: "slot_unavailable",

  /** The database is busy; retry after `Retry-After` seconds. */
  service_unavailable: "service_unavailable",

  /** Unexpected server failure; details are written to the server log only. */
  internal_error: "internal_error",
}

/** Body of every failed response under `/api`, whatever the `Accept` header. */
@example(#{ code: ErrorCode.not_found, message: "Ресурс не найден." })
model Error {
  /** Machine-readable reason. */
  @example(ErrorCode.not_found)
  code: ErrorCode;

  /** Human-readable message in Russian; a fallback for clients that have no text of their own for `code`. */
  @example("Ресурс не найден.")
  message: string;

  /** Only for `validation_failed`: messages per request field. */
  @example(#{ name: #["Поле name обязательно."] })
  errors?: Record<string[]>;
}

/*
 * Error responses take the action of their operation as a template argument: each response of the
 * OpenAPI document then gets its own description (vacuum `description-duplication`).
 */

/** Unexpected server failure; details are written to the server log only. */
@error
@doc("Unexpected server failure while ${Action}; details are written to the server log only.")
model InternalServerErrorResponse<Action extends valueof string> {
  @statusCode statusCode: 500;
  @body body: Error;
}

/** Unknown meeting type: no meeting type has the id of the path, whatever its format. */
@error
@doc("Unknown meeting type while ${Action}: no meeting type has this id, whatever its format.")
model MeetingTypeNotFoundResponse<Action extends valueof string> {
  @statusCode statusCode: 404;
  @body body: Error;
}

/** Error responses every operation except the health check may return; `Action` names the operation. */
alias CommonErrors<Action extends valueof string> = InternalServerErrorResponse<Action>;

/** Path parameter of the operations of one meeting type. */
model MeetingTypeIdParameter {
  /** Id of the meeting type; any unknown or malformed value answers 404. */
  @path meetingTypeId: string;
}

/** Template of a meeting that guests book; never changes after creation. */
@example(#{
  id: "intro",
  name: "Знакомство",
  description: "Короткий звонок, чтобы познакомиться и обсудить задачу",
  durationMinutes: 30,
})
model MeetingType {
  /** Unique identifier, part of the guest page address `/book/{id}`. */
  @pattern("^[a-z0-9]+(-[a-z0-9]+)*$")
  @minLength(3)
  @maxLength(64)
  @example("intro")
  id: string;

  /** Name shown to guests. */
  @minLength(1)
  @maxLength(100)
  @example("Знакомство")
  name: string;

  /** Plain text with line breaks preserved; `null` when there is no description. */
  @maxLength(1000)
  @example("Короткий звонок, чтобы познакомиться и обсудить задачу")
  description: string | null;

  /** Meeting length in minutes. */
  @minValue(5)
  @maxValue(720)
  @example(30)
  durationMinutes: int32;
}

/** Meeting types in creation order, oldest first. */
model MeetingTypeList {
  /** Meeting types, oldest first. */
  @example(#[
    #{
      id: "intro",
      name: "Знакомство",
      description: "Короткий звонок, чтобы познакомиться и обсудить задачу",
      durationMinutes: 30,
    }
  ])
  items: MeetingType[];
}

/** The catalog of meeting types. */
model MeetingTypeListResponse {
  @statusCode statusCode: 200;
  @body body: MeetingTypeList;
}

/** The meeting type. */
model MeetingTypeResponse {
  @statusCode statusCode: 200;
  @body body: MeetingType;
}

/** Окно бронирования: today and the next 13 days in the owner time zone. */
model BookingWindow {
  /** Midnight of today in the owner time zone, with its offset. */
  @example(offsetDateTime.fromISO("2026-12-08T00:00:00+03:00"))
  start: offsetDateTime;

  /** Midnight after the 14th day in the owner time zone, with its offset; not part of the window. */
  @example(offsetDateTime.fromISO("2026-12-22T00:00:00+03:00"))
  end: offsetDateTime;
}

/** Free slots of a meeting type at the moment of the request. */
model Slots {
  /**
   * Moments at which a meeting of this type can start, ascending, without duplicates, with the offset
   * of the owner time zone. A slot ends `durationMinutes` after its start. Empty when nothing is free.
   */
  @example(#[offsetDateTime.fromISO("2026-12-08T10:00:00+03:00")])
  slots: offsetDateTime[];

  /** The booking window the slots belong to. */
  @example(#{
    start: offsetDateTime.fromISO("2026-12-08T00:00:00+03:00"),
    end: offsetDateTime.fromISO("2026-12-22T00:00:00+03:00"),
  })
  bookingWindow: BookingWindow;

  /** IANA name of the owner time zone. */
  @example("Europe/Moscow")
  ownerTimeZone: string;
}

/** Free slots of the meeting type. */
model SlotsResponse {
  @statusCode statusCode: 200;
  @body body: Slots;
}

@route("/api/meeting-types")
interface MeetingTypes {
  /** Lists every meeting type in creation order, oldest first. */
  @get
  @tag("Guest")
  @operationId("listMeetingTypes")
  @opExample(
    #{
      returnType: #{
        statusCode: 200,
        body: #{
          items: #[
            #{
              id: "intro",
              name: "Знакомство",
              description: "Короткий звонок, чтобы познакомиться и обсудить задачу",
              durationMinutes: 30,
            },
            #{
              id: "consultation",
              name: "Консультация",
              description: "Подробный разбор вашего вопроса",
              durationMinutes: 60,
            }
          ],
        },
      },
    },
    #{ title: "Demo meeting types" }
  )
  @opExample(
    #{
      returnType: #{
        statusCode: 500,
        body: #{
          code: ErrorCode.internal_error,
          message: "Внутренняя ошибка сервера.",
        },
      },
    },
    #{ title: "Internal error" }
  )
  list(): MeetingTypeListResponse | CommonErrors<"listing meeting types">;

  /** Returns one meeting type by its id. */
  @get
  @route("{meetingTypeId}")
  @tag("Guest")
  @operationId("getMeetingType")
  @opExample(
    #{
      parameters: #{ meetingTypeId: "intro" },
      returnType: #{
        statusCode: 200,
        body: #{
          id: "intro",
          name: "Знакомство",
          description: "Короткий звонок, чтобы познакомиться и обсудить задачу",
          durationMinutes: 30,
        },
      },
    },
    #{ title: "Demo meeting type" }
  )
  @opExample(
    #{
      parameters: #{ meetingTypeId: "no-such-type" },
      returnType: #{
        statusCode: 404,
        body: #{ code: ErrorCode.not_found, message: "Ресурс не найден." },
      },
    },
    #{ title: "Unknown meeting type" }
  )
  @opExample(
    #{
      parameters: #{ meetingTypeId: "intro" },
      returnType: #{
        statusCode: 500,
        body: #{
          code: ErrorCode.internal_error,
          message: "Внутренняя ошибка сервера.",
        },
      },
    },
    #{ title: "Internal error" }
  )
  get(...MeetingTypeIdParameter):
    | MeetingTypeResponse
    | MeetingTypeNotFoundResponse<"getting the meeting type">
    | CommonErrors<"getting the meeting type">;

  /**
   * Lists the free slots of a meeting type in the booking window at the moment of the request, computed
   * from the schedule rules of the server configuration. Busy time of other meetings is never disclosed.
   */
  @get
  @route("{meetingTypeId}/slots")
  @tag("Guest")
  @operationId("listSlots")
  @opExample(
    #{
      parameters: #{ meetingTypeId: "consultation" },
      returnType: #{
        statusCode: 200,
        body: #{
          slots: #[
            offsetDateTime.fromISO("2026-12-08T10:00:00+03:00"),
            offsetDateTime.fromISO("2026-12-08T10:30:00+03:00"),
            offsetDateTime.fromISO("2026-12-09T09:00:00+03:00")
          ],
          bookingWindow: #{
            start: offsetDateTime.fromISO("2026-12-08T00:00:00+03:00"),
            end: offsetDateTime.fromISO("2026-12-22T00:00:00+03:00"),
          },
          ownerTimeZone: "Europe/Moscow",
        },
      },
    },
    #{ title: "Free slots of a demo meeting type" }
  )
  @opExample(
    #{
      parameters: #{ meetingTypeId: "no-such-type" },
      returnType: #{
        statusCode: 404,
        body: #{ code: ErrorCode.not_found, message: "Ресурс не найден." },
      },
    },
    #{ title: "Unknown meeting type" }
  )
  @opExample(
    #{
      parameters: #{ meetingTypeId: "consultation" },
      returnType: #{
        statusCode: 500,
        body: #{
          code: ErrorCode.internal_error,
          message: "Внутренняя ошибка сервера.",
        },
      },
    },
    #{ title: "Internal error" }
  )
  listSlots(...MeetingTypeIdParameter):
    | SlotsResponse
    | MeetingTypeNotFoundResponse<"listing free slots">
    | CommonErrors<"listing free slots">;
}
