import crypto from "crypto";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

const globalForDb = globalThis;

function getSslConfig() {
  if (process.env.DB_SSL !== "true") {
    return undefined;
  }

  if (process.env.DB_SSL_CA) {
    return {
      ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"),
      rejectUnauthorized: true,
    };
  }

  return {
    minVersion: "TLSv1.2",
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === "true",
  };
}

const PLACEHOLDER_VALUES = new Set([
  "your-mysql-host.example.com",
  "your_db_username",
  "your_db_password",
  "your_db_name",
]);

function getDbConfig() {
  const host = process.env.DB_HOST?.trim();
  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME?.trim();

  const missing = [
    ["DB_HOST", host],
    ["DB_USER", user],
    ["DB_PASSWORD", password],
    ["DB_NAME", database],
  ]
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing required MySQL environment variables: ${missing.join(", ")}.`
    );
  }

  if (
    PLACEHOLDER_VALUES.has(host) ||
    PLACEHOLDER_VALUES.has(user) ||
    PLACEHOLDER_VALUES.has(password) ||
    PLACEHOLDER_VALUES.has(database)
  ) {
    throw new Error(
      "MySQL environment variables in .env.local still contain placeholder values. Update DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME."
    );
  }

  return {
    host,
    port: Number(process.env.DB_PORT || 3306),
    user,
    password,
    database,
    ssl: getSslConfig(),
  };
}

export function getPool() {
  const config = getDbConfig();
  const poolKey = `${config.host}:${config.port}:${config.user}:${config.database}:${process.env.DB_SSL || ""}`;

  if (globalForDb.__mysqlPool && globalForDb.__mysqlPoolKey === poolKey) {
    return globalForDb.__mysqlPool;
  }

  if (globalForDb.__mysqlPool) {
    void globalForDb.__mysqlPool.end().catch(() => {});
    globalForDb.__mysqlInitialized = false;
    globalForDb.__mysqlInitPromise = null;
  }

  const pool = mysql.createPool({
    ...config,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

  globalForDb.__mysqlPool = pool;
  globalForDb.__mysqlPoolKey = poolKey;
  return pool;
}

const BCRYPT_COST = 12;

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password, storedPassword) {
  if (typeof storedPassword !== "string" || !storedPassword) {
    return false;
  }

  if (
    storedPassword.startsWith("$2a$") ||
    storedPassword.startsWith("$2b$") ||
    storedPassword.startsWith("$2y$")
  ) {
    return bcrypt.compare(password, storedPassword);
  }

  // Legacy scrypt$ verification for previously seeded rows
  if (storedPassword.startsWith("scrypt$")) {
    const parts = storedPassword.split("$");
    if (parts.length !== 3) return false;
    const [, salt, originalHashHex] = parts;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const originalKey = Buffer.from(originalHashHex, "hex");
    if (derivedKey.length !== originalKey.length) return false;
    return crypto.timingSafeEqual(derivedKey, originalKey);
  }

  return false;
}

const SAMPLE_RECORDS = [
  {
    full_name: "Aarav Sharma",
    email: "aarav.sharma@example.edu",
    department: "Computer Science",
    role: "Senior Student",
  },
  {
    full_name: "Maya Lin",
    email: "maya.lin@example.edu",
    department: "Engineering",
    role: "Research Associate",
  },
  {
    full_name: "Daniel Brooks",
    email: "daniel.brooks@example.edu",
    department: "Data Analytics",
    role: "Teaching Assistant",
  },
];

async function ensureDatabaseExists() {
  const config = getDbConfig();
  const connection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    ssl: config.ssl,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(config.database)}`
    );
  } finally {
    await connection.end();
  }
}

async function runInitDb() {
  const pool = getPool();

  try {
    await pool.query("SELECT 1");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ER_BAD_DB_ERROR") {
      await ensureDatabaseExists();
    } else {
      throw error;
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS records (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      department VARCHAR(100) NOT NULL,
      role VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS revoked_sessions (
      jti VARCHAR(64) PRIMARY KEY,
      expires_at BIGINT NOT NULL
    )
  `);

  const [userRows] = await pool.query("SELECT COUNT(*) AS count FROM users");
  const userCount = Number(userRows[0]?.count ?? 0);

  if (userCount === 0) {
    const hashedPassword = await hashPassword("admin123");
    await pool.query(
      "INSERT IGNORE INTO users (username, password) VALUES (?, ?)",
      ["admin", hashedPassword]
    );
  }

  const [recordRows] = await pool.query(
    "SELECT COUNT(*) AS count FROM records"
  );
  const recordCount = Number(recordRows[0]?.count ?? 0);

  if (recordCount === 0) {
    for (const record of SAMPLE_RECORDS) {
      await pool.query(
        "INSERT INTO records (full_name, email, department, role) VALUES (?, ?, ?, ?)",
        [record.full_name, record.email, record.department, record.role]
      );
    }
  }
}

export async function initDb() {
  const pool = getPool();

  if (globalForDb.__mysqlInitialized) {
    return pool;
  }

  if (!globalForDb.__mysqlInitPromise) {
    globalForDb.__mysqlInitPromise = runInitDb()
      .then(() => {
        globalForDb.__mysqlInitialized = true;
      })
      .catch((error) => {
        globalForDb.__mysqlInitPromise = null;
        throw error;
      });
  }

  await globalForDb.__mysqlInitPromise;
  return pool;
}
