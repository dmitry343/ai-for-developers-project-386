import "@typespec/http";
import "@typespec/openapi";

using Http;
using OpenAPI;

@service(#{ title: "Call Calendar API" })
@server("http://localhost:8000", "Local Laravel backend")
namespace CallCalendar;

/** Application status reported by the health check. */
enum HealthStatus {
  ok: "ok",
}

model Health {
  /** Always `ok` while the application can serve requests. */
  status: HealthStatus;
}

@route("/api/health")
@tag("System")
interface System {
  /** Reports that the backend is up. */
  @get
  @operationId("getHealth")
  health(): {
    @statusCode statusCode: 200;
    @body body: Health;
  };
}
