/**
 * Server-side data store.
 *
 * WHY THIS FILE EXISTS
 * ---------------------
 * The original app saved RSVPs to `localStorage`, which is scoped to each
 * guest's own browser. That means the couple could never see anyone's RSVP
 * unless they opened the site on that exact guest's device, and the "admin
 * panel" only ever showed the current visitor's own submission. This module
 * replaces that with a real server-side store that every visitor reads from
 * and writes to, via the API routes in `src/app/api/*`.
 *
 * IMPORTANT - PRODUCTION NOTE
 * ---------------------------
 * This implementation persists to a JSON file on disk (`.data/db.json`).
 * That's fine for local development or a traditional always-on Node server,
 * but most serverless hosts (e.g. Vercel) use an ephemeral, sometimes
 * read-only filesystem per invocation - writes can silently disappear
 * between requests. Before deploying somewhere serverless, swap the four
 * functions below (`readDb` / `writeDb`) for a real managed store, e.g.:
 *   - Vercel KV / Upstash Redis (drop-in key-value store)
 *   - Supabase / Postgres (if you also want relational querying)
 *   - A Google Sheet via a small Apps Script webhook (no DB hosting needed)
 * Everything that calls this module (the API routes) is written against
 * plain async functions, so swapping the storage backend only means editing
 * this one file.
 */

import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const EMPTY_DB = {
  rsvps: [],
  messages: [],
  blessings: [],
};

async function ensureDb() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(DB_PATH);
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
  }
}

async function readDb() {
  await ensureDb();
  const raw = await fs.readFile(DB_PATH, 'utf-8');
  try {
    return { ...EMPTY_DB, ...JSON.parse(raw) };
  } catch {
    return { ...EMPTY_DB };
  }
}

async function writeDb(db) {
  await ensureDb();
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

// ---------- RSVPs ----------

export async function listRsvps() {
  const db = await readDb();
  return db.rsvps;
}

export async function addRsvp({ name, guests, attending, message }) {
  const db = await readDb();
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name,
    guests,
    attending,
    message: message || '',
    timestamp: new Date().toISOString(),
  };
  db.rsvps.unshift(entry);
  await writeDb(db);
  return entry;
}

export async function deleteRsvp(id) {
  const db = await readDb();
  db.rsvps = db.rsvps.filter((r) => r.id !== id);
  await writeDb(db);
}

export async function clearRsvps() {
  const db = await readDb();
  db.rsvps = [];
  await writeDb(db);
}

// ---------- Guest messages ----------

export async function listMessages() {
  const db = await readDb();
  return db.messages;
}

export async function addMessage({ name, message }) {
  const db = await readDb();
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name: name || 'Guest',
    message,
    timestamp: new Date().toISOString(),
  };
  db.messages.unshift(entry);
  await writeDb(db);
  return entry;
}

// ---------- Blessings ----------

export async function listBlessings() {
  const db = await readDb();
  return db.blessings;
}

export async function addBlessing({ name, text }) {
  const db = await readDb();
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name: name || 'Guest',
    text,
    timestamp: new Date().toISOString(),
  };
  db.blessings.unshift(entry);
  await writeDb(db);
  return entry;
}
