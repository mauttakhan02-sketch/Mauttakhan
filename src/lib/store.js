import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const DB_KEY = 'wedding-db';

const EMPTY_DB = {
  rsvps: [],
  messages: [],
  blessings: [],
};

async function readDb() {
  const db = await redis.get(DB_KEY);
  return db ? { ...EMPTY_DB, ...db } : { ...EMPTY_DB };
}

async function writeDb(db) {
  await redis.set(DB_KEY, db);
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