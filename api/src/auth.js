import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { query } from "./db.js";

export async function authenticate(email, password) {
  const result = await query(
    "SELECT id, name, email, role, password_hash FROM users WHERE lower(email) = lower($1)",
    [email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return null;

  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: "8h" });
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  };
}

export async function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const result = await query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [payload.sub]
    );
    if (!result.rows[0]) return res.status(401).json({ error: "Account is no longer available" });
    req.user = result.rows[0];
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Session expired or invalid" });
    }
    return next(error);
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "Insufficient permissions" });
    return next();
  };
}
