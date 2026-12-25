import { env } from "cloudflare:workers";

export function statement(sql: string, ...values: (string | number | boolean | null)[]) {
  return env.DB.prepare(sql).bind(...values.map(value => typeof value === "boolean" ? Number(value) : value));
}

function decode<T>(row: Record<string, unknown>): T {
  for (const field of ["createdAt", "updatedAt"]) {
    if (typeof row[field] === "string" || typeof row[field] === "number") {
      const value = row[field];
      row[field] = new Date(typeof value === "string" && !value.includes("T") ? value.replace(" ", "T") + "Z" : value);
    }
  }
  if (typeof row.completed === "number") row.completed = Boolean(row.completed);
  return row as T;
}

export async function one<T>(sql: string, ...values: (string | number | boolean | null)[]): Promise<T | null> {
  const row = await statement(sql, ...values).first<Record<string, unknown>>();
  return row ? decode<T>(row) : null;
}

export async function many<T>(sql: string, ...values: (string | number | boolean | null)[]): Promise<T[]> {
  const { results } = await statement(sql, ...values).all<Record<string, unknown>>();
  return results.map(row => decode<T>(row));
}

export async function required<T>(sql: string, ...values: (string | number | boolean | null)[]): Promise<T> {
  const row = await one<T>(sql, ...values);
  if (!row) throw new Error("Record not found");
  return row;
}

export function batch(statements: D1PreparedStatement[]) {
  return env.DB.batch(statements);
}
