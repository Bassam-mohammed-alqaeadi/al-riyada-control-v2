import "server-only";
import { readApi } from "@/lib/api/client";

function matchesStatus(value: unknown, expected: string): boolean {
  if (typeof value !== "object" || value === null || !("data" in value)) return false;
  const data = value.data;
  return typeof data === "object" && data !== null && "status" in data && data.status === expected;
}

async function check(path: string, expected: string): Promise<boolean> {
  try {
    return matchesStatus(await readApi(path), expected);
  } catch {
    return false;
  }
}

export async function getDiagnostics() {
  const [api, database] = await Promise.all([
    check("/api/v1/health", "ok"),
    check("/api/v1/ready", "ready"),
  ]);
  return { api, database };
}
