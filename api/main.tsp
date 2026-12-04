import "@typespec/http";
import "@typespec/openapi";

using Http;
using OpenAPI;

/** API of the call calendar: the owner publishes meeting types, guests book free slots. */
@service(#{ title: "Call Calendar API" })
@server("http://localhost:8000", "Local Laravel backend")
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
