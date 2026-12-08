import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { authenticate, allowRoles, requireAuth } from "./auth.js";
import { config } from "./config.js";
import { pool, query } from "./db.js";
import { getSlaDueAt, getSlaState } from "./sla.js";
import { commentSchema, createRequestSchema, updateRequestSchema } from "./validation.js";

export const app = express();
app.use(helmet());
app.use(cors({ origin: config.webOrigin }));
app.use(express.json({ limit: "32kb" }));
app.param("id", (req, res, next, id) => {
  if (!z.string().uuid().safeParse(id).success) return res.status(400).json({ error: "Request ID must be a valid UUID" });
  return next();
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
app.post("/api/auth/login", loginLimiter, async (req, res, next) => {
  try {
    const body = z.object({
      email: z.string().email().max(254),
      password: z.string().min(1).max(200)
    }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Enter a valid email and password" });
    const result = await authenticate(body.data.email, body.data.password);
    if (!result) return res.status(401).json({ error: "Email or password is incorrect" });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/health", async (_req, res, next) => {
  try {
    await query("SELECT 1");
    return res.json({ status: "ok", database: "connected" });
  } catch (error) {
    return next(error);
  }
});

app.use("/api", requireAuth);

function decorateRequest(row) {
  return {
    ...row,
    slaState: getSlaState(row.sla_due_at, row.status)
  };
}

const requestSelect = `
  SELECT r.id, r.title, r.description, r.category, r.priority, r.status,
         r.created_at, r.updated_at, r.sla_due_at,
         requester.id AS requester_id, requester.name AS requester_name,
         assignee.id AS assignee_id, assignee.name AS assignee_name
  FROM service_requests r
  JOIN users requester ON requester.id = r.requester_id
  LEFT JOIN users assignee ON assignee.id = r.assignee_id`;

app.get("/api/me", (req, res) => res.json({ user: req.user }));

app.get("/api/users", allowRoles("agent", "admin"), async (_req, res, next) => {
  try {
    const result = await query(
      "SELECT id, name, email, role FROM users WHERE role IN ('agent', 'admin') ORDER BY name"
    );
    return res.json({ users: result.rows });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/requests", async (req, res, next) => {
  try {
    const values = [];
    const filters = [];
    if (req.user.role === "employee") {
      values.push(req.user.id);
      filters.push(`r.requester_id = $${values.length}`);
    }
    for (const [key, column] of [["status", "r.status"], ["category", "r.category"], ["priority", "r.priority"]]) {
      const value = req.query[key];
      if (value) {
        values.push(value);
        filters.push(`${column} = $${values.length}`);
      }
    }
    const result = await query(
      `${requestSelect}
       ${filters.length ? `WHERE ${filters.join(" AND ")}` : ""}
       ORDER BY r.created_at DESC LIMIT 200`,
      values
    );
    return res.json({ requests: result.rows.map(decorateRequest) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/dashboard", async (req, res, next) => {
  try {
    const isEmployee = req.user.role === "employee";
    const values = isEmployee ? [req.user.id] : [];
    const where = isEmployee ? "WHERE requester_id = $1" : "";
    const result = await query(
      `SELECT count(*)::int AS total,
        count(*) FILTER (WHERE status = 'open')::int AS open,
        count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
        count(*) FILTER (WHERE status = 'resolved')::int AS resolved,
        count(*) FILTER (WHERE status NOT IN ('resolved', 'closed') AND sla_due_at < now())::int AS breached,
        count(*) FILTER (WHERE status NOT IN ('resolved', 'closed') AND sla_due_at >= now())::int AS on_track
       FROM service_requests ${where}`,
      values
    );
    const categories = await query(
      `SELECT category, count(*)::int AS count FROM service_requests ${where}
       ${where ? "AND" : "WHERE"} created_at >= now() - interval '30 days'
       GROUP BY category ORDER BY category`,
      values
    );
    return res.json({ metrics: result.rows[0], categories: categories.rows });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/requests", async (req, res, next) => {
  const parsed = createRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please correct the highlighted fields", details: parsed.error.flatten().fieldErrors });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { title, description, category, priority } = parsed.data;
    const created = await client.query(
      `INSERT INTO service_requests (title, description, category, priority, requester_id, sla_due_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [title, description, category, priority, req.user.id, getSlaDueAt(priority)]
    );
    await client.query(
      `INSERT INTO request_activities (request_id, actor_id, action, details)
       VALUES ($1, $2, 'created', $3)`,
      [created.rows[0].id, req.user.id, JSON.stringify({ title, priority })]
    );
    await client.query("COMMIT");
    const result = await query(`${requestSelect} WHERE r.id = $1`, [created.rows[0].id]);
    return res.status(201).json({ request: decorateRequest(result.rows[0]) });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

app.get("/api/requests/:id", async (req, res, next) => {
  try {
    const result = await query(`${requestSelect} WHERE r.id = $1`, [req.params.id]);
    const request = result.rows[0];
    if (!request) return res.status(404).json({ error: "Request not found" });
    if (req.user.role === "employee" && request.requester_id !== req.user.id) {
      return res.status(403).json({ error: "You can only view your own requests" });
    }
    const activity = await query(
      `SELECT a.id, a.action, a.details, a.created_at, u.name AS actor_name, u.role AS actor_role
       FROM request_activities a JOIN users u ON u.id = a.actor_id
       WHERE a.request_id = $1 ORDER BY a.created_at ASC`,
      [req.params.id]
    );
    return res.json({ request: decorateRequest(request), activity: activity.rows });
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/requests/:id", allowRoles("agent", "admin"), async (req, res, next) => {
  const parsed = updateRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please provide valid request updates", details: parsed.error.flatten().fieldErrors });

  const { status, priority, assigneeId, comment } = parsed.data;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query("SELECT * FROM service_requests WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (!existing.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Request not found" });
    }
    const current = existing.rows[0];
    if (assigneeId) {
      const assignee = await client.query("SELECT role FROM users WHERE id = $1", [assigneeId]);
      if (!assignee.rows[0] || !["agent", "admin"].includes(assignee.rows[0].role)) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "Assignee must be an active agent or admin" });
      }
    }
    if (current.status === "closed" && status && status !== "closed") {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Closed requests cannot be reopened" });
    }

    const nextPriority = priority || current.priority;
    const updated = await client.query(
      `UPDATE service_requests SET
         status = COALESCE($2, status),
         priority = COALESCE($3, priority),
         assignee_id = CASE WHEN $4::boolean THEN $5::uuid ELSE assignee_id END,
         sla_due_at = CASE WHEN $3::text IS NOT NULL AND status NOT IN ('resolved', 'closed') THEN $6 ELSE sla_due_at END,
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [req.params.id, status || null, priority || null, assigneeId !== undefined, assigneeId ?? null, getSlaDueAt(nextPriority, current.created_at)]
    );

    const changes = [];
    if (status && status !== current.status) changes.push({ action: "status_changed", details: { from: current.status, to: status } });
    if (priority && priority !== current.priority) changes.push({ action: "priority_changed", details: { from: current.priority, to: priority } });
    if (assigneeId !== undefined && assigneeId !== current.assignee_id) changes.push({ action: "assigned", details: { assigneeId } });
    if (comment) changes.push({ action: "comment", details: { body: comment } });
    for (const change of changes) {
      await client.query(
        "INSERT INTO request_activities (request_id, actor_id, action, details) VALUES ($1, $2, $3, $4)",
        [req.params.id, req.user.id, change.action, JSON.stringify(change.details)]
      );
    }
    await client.query("COMMIT");
    const result = await query(`${requestSelect} WHERE r.id = $1`, [req.params.id]);
    return res.json({ request: decorateRequest(result.rows[0]), updated: updated.rowCount === 1 });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

app.post("/api/requests/:id/comments", async (req, res, next) => {
  const parsed = commentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Comment must contain between 1 and 2000 characters" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const request = await client.query("SELECT requester_id FROM service_requests WHERE id = $1 FOR UPDATE", [req.params.id]);
    if (!request.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Request not found" });
    }
    if (req.user.role === "employee" && request.rows[0].requester_id !== req.user.id) {
      await client.query("ROLLBACK");
      return res.status(403).json({ error: "You can only comment on your own requests" });
    }
    await client.query(
      "INSERT INTO request_activities (request_id, actor_id, action, details) VALUES ($1, $2, 'comment', $3)",
      [req.params.id, req.user.id, JSON.stringify({ body: parsed.data.body })]
    );
    await client.query("UPDATE service_requests SET updated_at = now() WHERE id = $1", [req.params.id]);
    await client.query("COMMIT");
    return res.status(201).json({ message: "Comment added" });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must contain valid JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large" });
  if (err.code === "23503") return res.status(400).json({ error: "The selected related record does not exist" });
  return res.status(500).json({ error: "Unexpected server error" });
});
