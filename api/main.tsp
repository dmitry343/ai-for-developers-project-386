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

/** Unexpected server failure; details are written to the server log only. */
@error
model InternalServerErrorResponse {
  @statusCode statusCode: 500;
  @body body: Error;
}

/** Error responses every operation except the health check may return. */
alias CommonErrors = InternalServerErrorResponse;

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
  list(): MeetingTypeListResponse | CommonErrors;
}
