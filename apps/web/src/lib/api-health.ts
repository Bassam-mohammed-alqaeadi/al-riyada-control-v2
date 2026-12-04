import "server-only";


export async function checkApi(): Promise<boolean> {

  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

  try {

    const response = await fetch(new URL("/api/v1/health", base), {

      cache: "no-store",

      signal: AbortSignal.timeout(2500),

    });

    if (!response.ok) return false;

    const payload: unknown = await response.json();

    return (

      typeof payload === "object" &&

      payload !== null &&

      "data" in payload &&

      typeof payload.data === "object" &&

      payload.data !== null &&

      "status" in payload.data &&

      payload.data.status === "ok"

    );

  } catch {

    return false;

  }

}
