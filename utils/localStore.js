import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";

export function database() {
  if (!globalThis.foodLensDatabase) {
    mkdirSync(".foodlens", { recursive: true });
    const db = new DatabaseSync(".foodlens/accounts.sqlite");
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, email TEXT UNIQUE, salt TEXT, password_hash BLOB
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), expires INTEGER
      );
      CREATE TABLE IF NOT EXISTS records (
        user_id TEXT REFERENCES users(id), collection TEXT, id TEXT, body TEXT,
        PRIMARY KEY (user_id, collection, id)
      );
    `);
    globalThis.foodLensDatabase = db;
  }
  return globalThis.foodLensDatabase;
}

export function currentUser(req) {
  return database().prepare(`
    SELECT users.id, users.email FROM sessions JOIN users ON sessions.user_id = users.id
    WHERE token = ? AND expires > ?
  `).get(req.cookies.foodlens_session || "", Date.now());
}

export function readRecords(userId, collection) {
  return database().prepare(`
    SELECT body FROM records WHERE user_id = ? AND collection = ? ORDER BY rowid DESC
  `).all(userId, collection).map(row => JSON.parse(row.body));
}

export function saveRecord(userId, collection, fields) {
  const id = ["user_goals", "savings_challenges"].includes(collection) ? userId : randomUUID();
  const body = JSON.stringify({ ...fields, id, user_id: userId, created_at: new Date().toISOString() });
  database().prepare(`
    INSERT INTO records VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, collection, id) DO UPDATE SET body = json_patch(records.body, excluded.body)
  `).run(userId, collection, id, body);
}
