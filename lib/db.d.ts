import type { Pool } from "mysql2/promise";

export function getPool(): Pool;
export function hashPassword(password: string): Promise<string>;
export function verifyPassword(
  password: string,
  storedPassword: string
): Promise<boolean>;
export function initDb(): Promise<Pool>;
