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
  "<PASSWORD>",
]);

function parseDatabaseUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid DATABASE_URL connection string.");
  }

  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mysql2:") {
    throw new Error("DATABASE_URL must use the mysql:// scheme.");
  }

  const host = parsed.hostname?.trim();
  const port = Number(parsed.port || 3306);
  const user = decodeURIComponent(parsed.username || "").trim();
  const password = decodeURIComponent(parsed.password || "");
  const database = parsed.pathname.replace(/^\/+/, "").trim();

  if (!host || !user || !password || !database) {
    throw new Error(
      "DATABASE_URL must include host, username, password, and database name."
    );
  }

  if (
    PLACEHOLDER_VALUES.has(host) ||
    PLACEHOLDER_VALUES.has(user) ||
    PLACEHOLDER_VALUES.has(password) ||
    PLACEHOLDER_VALUES.has(database)
  ) {
    throw new Error(
      "DATABASE_URL still contains placeholder values (e.g. <PASSWORD>). Replace <PASSWORD> with your real database password."
    );
  }

  const sslParam = parsed.searchParams.get("ssl") || parsed.searchParams.get("sslaccept");
  const requiresSsl =
    process.env.DB_SSL === "true" ||
    Boolean(sslParam && sslParam !== "false") ||
    host.endsWith(".tidbcloud.com") ||
    host.endsWith(".aivencloud.com");

  return {
    host,
    port,
    user,
    password,
    database,
    ssl: requiresSsl
      ? getSslConfig() ?? {
          minVersion: "TLSv1.2",
          rejectUnauthorized:
            process.env.DB_SSL_REJECT_UNAUTHORIZED === "true",
        }
      : undefined,
  };
}

function getDbConfig() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    return parseDatabaseUrl(databaseUrl);
  }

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
      `Missing required MySQL environment variables: ${missing.join(", ")} (or set DATABASE_URL).`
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
  const poolKey = `${config.host}:${config.port}:${config.user}:${config.database}:${Boolean(config.ssl)}`;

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
    email: "aarav.sharma@zolvit.edu",
    department: "Computer Science",
    role: "Senior Student",
    record_type: "Student",
    status: "Active",
    phone: "+1 (415) 555-0142",
    location: "San Francisco, CA",
    notes: "Distributed systems capstone lead and peer mentor.",
  },
  {
    full_name: "Maya Lin",
    email: "maya.lin@zolvit.edu",
    department: "Engineering",
    role: "Staff Systems Engineer",
    record_type: "Employee",
    status: "Active",
    phone: "+1 (206) 555-0198",
    location: "Seattle, WA",
    notes: "Maintains internal platform infrastructure and CI pipelines.",
  },
  {
    full_name: "Daniel Brooks",
    email: "daniel.brooks@zolvit.edu",
    department: "Data Analytics",
    role: "Teaching Assistant",
    record_type: "Faculty",
    status: "Active",
    phone: "+1 (617) 555-0114",
    location: "Boston, MA",
    notes: "Leads statistical modeling labs and office hours.",
  },
  {
    full_name: "Elena Rostova",
    email: "elena.rostova@zolvit.edu",
    department: "Product Design",
    role: "Principal UX Designer",
    record_type: "Employee",
    status: "Onboarding",
    phone: "+1 (212) 555-0176",
    location: "New York, NY",
    notes: "Driving the new design system and accessibility audit.",
  },
  {
    full_name: "Marcus Vance",
    email: "marcus.vance@zolvit.edu",
    department: "Engineering",
    role: "Security Consultant",
    record_type: "Contractor",
    status: "Active",
    phone: "+1 (512) 555-0131",
    location: "Austin, TX",
    notes: "Quarterly SOC-2 & cloud database hardening engagement.",
  },
  {
    full_name: "Sofia Alvarez",
    email: "sofia.alvarez@zolvit.edu",
    department: "Operations",
    role: "People Operations Lead",
    record_type: "Employee",
    status: "On Leave",
    phone: "+1 (312) 555-0165",
    location: "Chicago, IL",
    notes: "Returning next month; covered by Operations Desk.",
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

async function ensureColumn(pool, database, table, column, definition) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [database, table, column]
  );

  if (Number(rows[0]?.count ?? 0) === 0) {
    await pool.query(
      `ALTER TABLE ${mysql.escapeId(table)} ADD COLUMN ${mysql.escapeId(column)} ${definition}`
    );
  }
}

async function ensureIndex(pool, database, table, indexName, columnListSql) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [database, table, indexName]
  );

  if (Number(rows[0]?.count ?? 0) === 0) {
    await pool.query(
      `CREATE INDEX ${mysql.escapeId(indexName)} ON ${mysql.escapeId(table)} (${columnListSql})`
    );
  }
}

async function runInitDb() {
  const config = getDbConfig();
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
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureColumn(
    pool,
    config.database,
    "users",
    "created_at",
    "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS records (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      department VARCHAR(100) NOT NULL,
      role VARCHAR(100) NOT NULL,
      record_type VARCHAR(40) NOT NULL DEFAULT 'Employee',
      status VARCHAR(40) NOT NULL DEFAULT 'Active',
      phone VARCHAR(40) NULL,
      location VARCHAR(100) NULL,
      notes TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureColumn(
    pool,
    config.database,
    "records",
    "record_type",
    "VARCHAR(40) NOT NULL DEFAULT 'Employee'"
  );
  await ensureColumn(
    pool,
    config.database,
    "records",
    "status",
    "VARCHAR(40) NOT NULL DEFAULT 'Active'"
  );
  await ensureColumn(pool, config.database, "records", "phone", "VARCHAR(40) NULL");
  await ensureColumn(pool, config.database, "records", "location", "VARCHAR(100) NULL");
  await ensureColumn(pool, config.database, "records", "notes", "TEXT NULL");
  await ensureColumn(
    pool,
    config.database,
    "records",
    "updated_at",
    "TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
  );

  await ensureIndex(pool, config.database, "records", "idx_records_department", "department");
  await ensureIndex(pool, config.database, "records", "idx_records_status", "status");
  await ensureIndex(pool, config.database, "records", "idx_records_type", "record_type");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS revoked_sessions (
      jti VARCHAR(64) PRIMARY KEY,
      expires_at BIGINT NOT NULL
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      actor VARCHAR(100) NOT NULL,
      action VARCHAR(50) NOT NULL,
      entity_type VARCHAR(50) NOT NULL DEFAULT 'record',
      entity_id INT NULL,
      summary VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureIndex(pool, config.database, "activity_logs", "idx_activity_created", "created_at");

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
        `INSERT INTO records
          (full_name, email, department, role, record_type, status, phone, location, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.full_name,
          record.email,
          record.department,
          record.role,
          record.record_type,
          record.status,
          record.phone,
          record.location,
          record.notes,
        ]
      );
    }

    await pool.query(
      `INSERT INTO activity_logs (actor, action, entity_type, entity_id, summary)
       VALUES (?, ?, ?, NULL, ?)`,
      [
        "system",
        "SEED",
        "record",
        `Initialized MySQL directory with ${SAMPLE_RECORDS.length} sample records`,
      ]
    );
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
