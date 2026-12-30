import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { currentUser, database, readRecords, saveRecord } from "../../utils/localStore";

const hashPassword = promisify(scrypt);
const duration = 7 * 24 * 60 * 60;
const collections = ["product_history", "user_goals", "savings_challenges", "ai_insights", "user_insights"];

export default async function handler(req, res) {
  if (process.env.NEXT_PUBLIC_LOCAL_AUTH !== "true") return res.status(404).end();
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")
      || req.headers["sec-fetch-site"] === "cross-site"
      || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) {
    return res.status(403).end();
  }

  const { action, collection, fields, email, password } = req.body;
  const db = database();
  const user = currentUser(req);
  if (action === "session") return res.json({ user: user || null });

  if (action === "read" || action === "save") {
    if (!user) return res.status(401).json({ error: "Please sign in again." });
    if (!collections.includes(collection)) return res.status(400).end();
    if (action === "read") return res.json({ data: readRecords(user.id, collection) });
    if (!fields || typeof fields !== "object" || Array.isArray(fields) || collection === "user_insights") {
      return res.status(400).end();
    }
    saveRecord(user.id, collection, fields);
    return res.json({ data: null });
  }

  const cookie = "Path=/; HttpOnly; SameSite=Strict";
  if (action === "logout") {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(req.cookies.foodlens_session || "");
    res.setHeader("Set-Cookie", `foodlens_session=; Max-Age=0; ${cookie}`);
    return res.json({ user: null });
  }
  if (!["signup", "login"].includes(action)) return res.status(400).end();
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+$/.test(email.trim()) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 1024) {
    return res.status(400).json({ error: "Use a password of 6 to 1024 characters." });
  }

  const address = email.trim().toLowerCase();
  let account = db.prepare("SELECT * FROM users WHERE email = ?").get(address);
  const salt = account?.salt || randomBytes(16).toString("hex");
  const hash = await hashPassword(password, salt, 64);
  if (action === "signup") {
    account = { id: randomUUID(), email: address };
    const result = db.prepare("INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)")
      .run(account.id, address, salt, hash);
    if (!result.changes) return res.status(409).json({ error: "Email already registered. Please log in." });
  } else if (!account || !timingSafeEqual(hash, account.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const token = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires <= ? OR token = ?").run(Date.now(), req.cookies.foodlens_session || "");
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(token, account.id, Date.now() + duration * 1000);
  res.setHeader("Set-Cookie", `foodlens_session=${token}; Max-Age=${duration}; ${cookie}`);
  return res.json({ user: { id: account.id, email: account.email } });
}
