import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";
import { getSettings, openDb, publicPhoto, uploadDir } from "./db.js";
import { seedPhotos } from "./seed.js";

loadEnv(path.resolve(import.meta.dirname, "../.env"));

const PORT = Number(process.env.PORT || 3000);
const GROUPS = new Set(["Avatar", "Shiva", "Yajna"]);
const db = openDb();
seedPhotos(db);
ensureAdmin(db);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => {
      const ext = extensionFor(file.mimetype);
      cb(null, `${crypto.randomBytes(8).toString("hex")}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  },
});

const app = express();
app.set("etag", false);
app.set("trust proxy", "loopback");
app.use((_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

app.post("/api/donate/webhook", express.raw({ type: "application/json" }), (req, res) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return res.status(503).json({ error: "Razorpay is not configured." });
  const expected = crypto
    .createHmac("sha256", secret)
    .update(req.body)
    .digest("hex");
  const given = req.get("x-razorpay-signature") || "";
  if (!safeEqual(expected, given)) return res.status(400).json({ error: "Bad signature." });
  const payload = JSON.parse(req.body.toString("utf8"));
  const payment = payload?.payload?.payment?.entity;
  if (payment?.order_id) {
    db.prepare(
      `UPDATE donations SET status = ?, payment_id = ? WHERE order_id = ?`
    ).run(payment.status === "captured" ? "paid" : payment.status, payment.id, payment.order_id);
  }
  res.json({ ok: true });
});

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/site", (_req, res) => {
  res.json(getSettings(db));
});

app.get("/api/photos", (_req, res) => {
  const rows = db.prepare("SELECT * FROM photos ORDER BY created_at ASC").all();
  res.json(rows.map(publicPhoto));
});

app.post("/api/admin/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const admin = db.prepare("SELECT * FROM admin WHERE email = ?").get(email);
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return res.status(401).json({ error: "এই তথ্য মিলছে না।" });
  }
  const id = crypto.randomBytes(24).toString("hex");
  const week = 7 * 24 * 60 * 60 * 1000;
  db.prepare("INSERT INTO sessions (id, expires_at) VALUES (?, ?)").run(id, Date.now() + week);
  res.setHeader("Set-Cookie", sessionCookie(id, week / 1000));
  res.json({ ok: true });
});

app.post("/api/admin/logout", (req, res) => {
  const id = readCookie(req, "sid");
  if (id) db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
  res.setHeader("Set-Cookie", sessionCookie("", 0));
  res.json({ ok: true });
});

app.get("/api/admin/me", requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.put("/api/admin/site", requireAdmin, (req, res) => {
  const allowed = ["tagline_bn", "tagline_en", "next_yajna", "home_text", "address", "hours", "map_url", "history"];
  const update = db.prepare("UPDATE settings SET value = ? WHERE key = ?");
  for (const key of allowed) {
    if (typeof req.body[key] === "string") update.run(req.body[key].trim().slice(0, 8000), key);
  }
  res.json(getSettings(db));
});

app.post("/api/admin/photos", requireAdmin, (req, res) => {
  upload.single("photo")(req, res, (err) => {
    if (err) return res.status(400).json({ error: "আট মেগাবাইটের কম জেপেগ, পিএনজি বা ওয়েবপি ছবি দিন।" });
    if (!req.file) return res.status(400).json({ error: "একটি ছবি বেছে নিন।" });
    const captionBn = String(req.body.captionBn || "").trim().slice(0, 120);
    const captionEn = captionBn;
    const group = String(req.body.group || "");
    if (!captionBn || !GROUPS.has(group)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "নাম ও বিভাগ দুটোই দিন।" });
    }
    const featured = req.body.featured === "1" ? 1 : 0;
    if (featured) db.prepare("UPDATE photos SET featured = 0").run();
    const info = db.prepare(
      "INSERT INTO photos (file, caption_bn, caption_en, grp, featured, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(req.file.filename, captionBn, captionEn, group, featured, Date.now());
    const row = db.prepare("SELECT * FROM photos WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(publicPhoto(row));
  });
});

app.post("/api/admin/photos/:id/cover", requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM photos WHERE id = ?").get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: "ছবি পাওয়া যায়নি।" });
  db.prepare("UPDATE photos SET featured = 0").run();
  db.prepare("UPDATE photos SET featured = 1 WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

app.delete("/api/admin/photos/:id", requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM photos WHERE id = ?").get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: "ছবি পাওয়া যায়নি।" });
  db.prepare("DELETE FROM photos WHERE id = ?").run(row.id);
  fs.rmSync(path.join(uploadDir, row.file), { force: true });
  res.json({ ok: true });
});

app.post("/api/donate/order", async (req, res) => {
  const rupees = Number(req.body.amount);
  if (!Number.isInteger(rupees) || rupees < 1 || rupees > 500000) {
    return res.status(400).json({ error: "Enter an amount in rupees." });
  }
  const name = String(req.body.name || "").trim().slice(0, 80);
  const phone = String(req.body.phone || "").trim().slice(0, 20);
  const amount = rupees * 100;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    const orderId = `local_${crypto.randomBytes(6).toString("hex")}`;
    db.prepare(
      "INSERT INTO donations (order_id, amount_paise, donor_name, donor_phone, status, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(orderId, amount, name, phone, "test", Date.now());
    return res.json({ mock: true, orderId, amount, currency: "INR" });
  }

  const { default: Razorpay } = await import("razorpay");
  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  try {
    const order = await razorpay.orders.create({ amount, currency: "INR", receipt: `sj_${Date.now()}` });
    db.prepare(
      "INSERT INTO donations (order_id, amount_paise, donor_name, donor_phone, status, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(order.id, amount, name, phone, "created", Date.now());
    res.json({ mock: false, keyId, orderId: order.id, amount, currency: "INR" });
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Razorpay did not create the order." });
  }
});

app.post("/api/donate/verify", (req, res) => {
  const { orderId, paymentId, signature } = req.body || {};
  const row = db.prepare("SELECT * FROM donations WHERE order_id = ?").get(String(orderId || ""));
  if (!row) return res.status(404).json({ error: "Order not found." });

  if (String(orderId).startsWith("local_")) {
    db.prepare("UPDATE donations SET status = ? WHERE order_id = ?").run("test", orderId);
    return res.json({ ok: true, mock: true, amount: row.amount_paise / 100 });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET || "";
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  if (!safeEqual(expected, String(signature || ""))) {
    return res.status(400).json({ error: "Payment could not be verified." });
  }
  db.prepare("UPDATE donations SET status = ?, payment_id = ? WHERE order_id = ?").run("paid", String(paymentId), orderId);
  res.json({ ok: true, mock: false, amount: row.amount_paise / 100 });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

const HOST = process.env.HOST || "127.0.0.1";
app.listen(PORT, HOST, () => {
  console.log(`Shivjagga API on http://${HOST}:${PORT}`);
});

function requireAdmin(req, res, next) {
  const id = readCookie(req, "sid");
  const session = id
    ? db.prepare("SELECT * FROM sessions WHERE id = ? AND expires_at > ?").get(id, Date.now())
    : null;
  if (!session) return res.status(401).json({ error: "Sign in required." });
  next();
}

function ensureAdmin(database) {
  const existing = database.prepare("SELECT id FROM admin LIMIT 1").get();
  if (existing) return;
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  if (!email || password.length < 8) {
    console.error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters before the first run.");
    process.exit(1);
  }
  database.prepare("INSERT INTO admin (email, password_hash) VALUES (?, ?)").run(email, hashPassword(password));
  console.log(`Admin created for ${email}`);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const next = crypto.scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return next.length === prev.length && crypto.timingSafeEqual(next, prev);
}

function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

function sessionCookie(value, maxAge) {
  const secure = process.env.COOKIE_SECURE === "1" ? "; Secure" : "";
  return `sid=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function extensionFor(mime) {
  if (mime === "image/png") return ".png";
  if (mime === "image/webp") return ".webp";
  return ".jpg";
}

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}
