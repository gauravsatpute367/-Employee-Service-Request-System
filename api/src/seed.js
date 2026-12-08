import bcrypt from "bcryptjs";
import { config } from "./config.js";
import { query } from "./db.js";

export async function seedDemoUsers() {
  if (!config.seedDemoUsers) return;
  if (!config.demoPassword || config.demoPassword.length < 12) {
    throw new Error("DEMO_PASSWORD must contain at least 12 characters when demo seeding is enabled");
  }
  const passwordHash = await bcrypt.hash(config.demoPassword, 12);
  const demoUsers = [
    ["Alex Morgan", "employee@arrowstack.demo", "employee"],
    ["Jordan Lee", "agent@arrowstack.demo", "agent"],
    ["Taylor Kim", "admin@arrowstack.demo", "admin"]
  ];

  for (const [name, email, role] of demoUsers) {
    await query(
      `INSERT INTO users (name, email, role, password_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [name, email, role, passwordHash]
    );
  }

  const existing = await query("SELECT count(*)::int AS count FROM service_requests");
  if (existing.rows[0].count > 0) return;

  const accounts = await query("SELECT id, role FROM users WHERE email IN ($1, $2, $3)", demoUsers.map((user) => user[1]));
  const usersByRole = Object.fromEntries(accounts.rows.map((user) => [user.role, user.id]));
  const samples = [
    ["New starter laptop setup", "A new team member starts next week and needs a laptop configured with standard development tools.", "IT", "high", "in_progress", "agent"],
    ["Update emergency contact details", "I need to update the emergency contact information on my employee profile.", "HR", "low", "open", null],
    ["Meeting room display not working", "The display in Cedar meeting room does not detect laptops connected through the HDMI input.", "Facilities", "medium", "open", null],
    ["VPN access request", "I am unable to connect to the company VPN while working remotely and need help restoring access.", "IT", "urgent", "resolved", "agent"],
    ["Benefits enrollment question", "Could someone clarify the enrollment window for the current benefits plan?", "HR", "medium", "closed", "admin"]
  ];

  for (const [title, description, category, priority, status, assigneeRole] of samples) {
    const dueAt = new Date(Date.now() + (priority === "urgent" ? -2 : 30) * 60 * 60 * 1000);
    const created = await query(
      `INSERT INTO service_requests
        (title, description, category, priority, status, requester_id, assignee_id, sla_due_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [title, description, category, priority, status, usersByRole.employee, assigneeRole ? usersByRole[assigneeRole] : null, dueAt]
    );
    await query(
      `INSERT INTO request_activities (request_id, actor_id, action, details)
       VALUES ($1, $2, 'created', $3)`,
      [created.rows[0].id, usersByRole.employee, JSON.stringify({ title, priority })]
    );
    if (status !== "open") {
      await query(
        `INSERT INTO request_activities (request_id, actor_id, action, details)
         VALUES ($1, $2, 'status_changed', $3)`,
        [created.rows[0].id, usersByRole[assigneeRole || "admin"], JSON.stringify({ from: "open", to: status })]
      );
    }
  }
}
