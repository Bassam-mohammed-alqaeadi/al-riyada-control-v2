import "server-only";

/** Narrow read-only server transport. Authenticated commands will use a separate reviewed contract. */
export async function readApi(path: string): Promise<unknown> {
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";
  const response = await fetch(new URL(path, base), {
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("API request failed");
  return response.json();
}
