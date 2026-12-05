import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export const root = path.resolve(import.meta.dirname, "..");
export const dataDir = path.join(root, "data");
export const uploadDir = path.join(dataDir, "uploads");

const DEFAULTS = {
  tagline_bn: "শিবযজ্ঞ বাড়ি, কোচবিহার। এখানে তুলসী যজ্ঞ ও দশাবতার পূজিত হন।",
  tagline_en: "",
  next_yajna: "",
  home_text: "এখানে প্রত্যেক বছরে শিব যজ্ঞ আর তুলসী যজ্ঞ পূজা অনুষ্ঠিত হয়.\nওম নাম শিবায়\nওঁ ত্র্যম্বকং যজামহে সুগন্ধিং পুষ্টিবর্ধনম্।\nউর্বারুকমিব বন্ধনান্ মৃত্যোর্মুক্ষীয় মাঽমৃতাৎ।\nওম নমো শ্রী বহুরূপায় বিষ্ণবে পারমাত্নায় স্বাহা .",
  address: "নতুন কোচবিহারের খাগড়াবাড়ি রোডে অবস্থিত।",
  hours: "সকাল ও সন্ধ্যার দর্শন",
  map_url: "",
  history: "",
};

const REPLACEMENTS = [
  ["tagline_bn", "কোচবিহারের শিবজঙ্গা। এখানে তুলসী যজ্ঞ ও দশাবতার পূজিত হন।", DEFAULTS.tagline_bn],
  ["tagline_bn", "শিবজঙ্গা বাড়ি, কোচবিহার। এখানে তুলসী যজ্ঞ ও দশাবতার পূজিত হন।", DEFAULTS.tagline_bn],
  ["address", "শিবজঙ্গা বাড়ি, কোচবিহার", DEFAULTS.address],
  ["address", "শিবযজ্ঞ বাড়ি, কোচবিহার", DEFAULTS.address],
  ["tagline_en", "Shivjagga, Cooch Behar. Home of the Tulsi yajna and the ten avatars.", ""],
  ["address", "Shivjagga, Cooch Behar, West Bengal", DEFAULTS.address],
  ["hours", "Morning and evening darshan", DEFAULTS.hours],
];

export function openDb() {
  fs.mkdirSync(uploadDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, "shivjagga.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY,
      file TEXT NOT NULL,
      caption_bn TEXT NOT NULL,
      caption_en TEXT NOT NULL,
      grp TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY,
      order_id TEXT UNIQUE,
      payment_id TEXT,
      amount_paise INTEGER NOT NULL,
      donor_name TEXT,
      donor_phone TEXT,
      status TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  const insert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(DEFAULTS)) insert.run(key, value);
  const replace = db.prepare("UPDATE settings SET value = ? WHERE key = ? AND value = ?");
  for (const [key, from, to] of REPLACEMENTS) replace.run(to, key, from);
  return db;
}

export function getSettings(db) {
  const rows = db.prepare("SELECT key, value FROM settings").all();
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export function publicPhoto(row) {
  return {
    id: row.id,
    src: `/media/${row.file}`,
    captionBn: row.caption_bn,
    captionEn: row.caption_en,
    group: row.grp,
    featured: Boolean(row.featured),
  };
}
