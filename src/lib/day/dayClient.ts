import type { AttendanceWrite, DayBundle, DayPlan, KidDayData } from "./types";

export interface DayStatus {
  configured: boolean;
  reachable: boolean;
  persistence: "memory" | "database";
  timeZone: string;
}

async function readBody(response: Response): Promise<Record<string, unknown>> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const error = typeof body.error === "string" ? body.error : response.statusText;
    throw new Error(error || "day_request_failed");
  }
  return body;
}

export async function fetchDayStatus(): Promise<DayStatus> {
  const response = await fetch("/api/days/status");
  const body = await readBody(response);
  return {
    configured: body.configured === true,
    reachable: body.reachable === true,
    persistence: body.persistence === "database" ? "database" : "memory",
    timeZone: typeof body.timeZone === "string" ? body.timeZone : "Europe/Zurich",
  };
}

export async function fetchDay(date: string): Promise<DayBundle | null> {
  const response = await fetch(`/api/days/${date}`);
  if (response.status === 503) return null;
  const body = await readBody(response);
  if (body.configured !== true) return null;
  return {
    date: String(body.date),
    timeZone: String(body.timeZone),
    attendance: body.attendance as DayBundle["attendance"],
    logs: body.logs as DayBundle["logs"],
    plan: body.plan as DayBundle["plan"],
  };
}

export async function putAttendance(date: string, write: AttendanceWrite): Promise<void> {
  const response = await fetch(`/api/days/${date}/attendance`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(write),
  });
  await readBody(response);
}

export async function putLogs(
  date: string,
  entries: { childId: string; patch: Partial<KidDayData> }[]
): Promise<void> {
  const response = await fetch(`/api/days/${date}/logs`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entries }),
  });
  await readBody(response);
}

export async function putPlan(date: string, plan: DayPlan): Promise<void> {
  const response = await fetch(`/api/days/${date}/plan`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(plan),
  });
  await readBody(response);
}
