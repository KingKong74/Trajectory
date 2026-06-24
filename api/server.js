// Trajectory API — single-user, stores the whole app state as one JSON document in Postgres.
import express from "express";
import pg from "pg";

const { Pool } = pg;
const PORT = process.env.PORT || 4000;
const WRITE_TOKEN = process.env.WRITE_TOKEN || ""; // optional; when set, PUT/DELETE require it

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
});

// the whole app lives in one row (id = 1)
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id         INTEGER PRIMARY KEY DEFAULT 1,
      data       JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT app_state_singleton CHECK (id = 1)
    );
  `);
}

const app = express();
app.use(express.json({ limit: "4mb" }));

// optional bearer-token gate on writes
function requireWrite(req, res, next) {
  if (!WRITE_TOKEN) return next();
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : req.get("x-write-token") || "";
  if (token === WRITE_TOKEN) return next();
  return res.status(401).json({ error: "write token required" });
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "up" });
  } catch (e) {
    res.status(503).json({ ok: false, db: "down", error: String(e.message || e) });
  }
});

app.get("/api/state", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT data, updated_at FROM app_state WHERE id = 1");
    if (!rows.length) return res.json({ empty: true, state: null });
    res.json({ empty: false, state: rows[0].data, updatedAt: rows[0].updated_at });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.put("/api/state", requireWrite, async (req, res) => {
  const state = req.body;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return res.status(400).json({ error: "body must be a state object" });
  }
  try {
    await pool.query(
      `INSERT INTO app_state (id, data, updated_at) VALUES (1, $1, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [state]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/state", requireWrite, async (_req, res) => {
  try {
    await pool.query("DELETE FROM app_state WHERE id = 1");
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

async function start() {
  // retry the initial connection so we survive Postgres still booting
  for (let attempt = 1; ; attempt++) {
    try {
      await initDb();
      break;
    } catch (e) {
      if (attempt >= 30) {
        console.error("DB init failed after retries:", e.message || e);
        process.exit(1);
      }
      console.log(`waiting for Postgres… (${attempt})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  app.listen(PORT, () => console.log(`trajectory-api listening on :${PORT}`));
}

start();
