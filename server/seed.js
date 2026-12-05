import fs from "node:fs";
import path from "node:path";
import { root, uploadDir } from "./db.js";

const PHOTOS = [
  ["temple.jpg", "মন্দির", "Temple", "Shiva", 1],
  ["narayan.jpg", "নারায়ণ", "Narayan", "Shiva", 0],
  ["lingam.jpg", "শিবলিঙ্গ", "Shiva lingam", "Shiva", 0],
  ["nandi.jpg", "নন্দী", "Nandi", "Shiva", 0],
  ["tulsi-tableau.jpg", "তুলসী যজ্ঞ", "Tulsi yajna", "Yajna", 0],
  ["radha-krishna.jpg", "রাধা কৃষ্ণ", "Radha Krishna", "Yajna", 0],
  ["yajna-mandap.jpg", "যজ্ঞ মণ্ডপ", "Yajna mandap", "Yajna", 0],
  ["yajna-stage.jpg", "তুলসী যজ্ঞ মঞ্চ", "Yajna stage", "Yajna", 0],
  ["altar.jpg", "সজ্জিত বেদী", "Decorated altar", "Yajna", 0],
  ["matsya.jpg", "মৎস্য অবতার", "Matsya", "Avatar", 0],
  ["kurma.jpg", "কূর্ম অবতার", "Kurma", "Avatar", 0],
  ["varaha.jpg", "বরাহ অবতার", "Varaha", "Avatar", 0],
  ["narasimha.jpg", "নৃসিংহ অবতার", "Narasimha", "Avatar", 0],
  ["vamana.jpg", "বামন অবতার", "Vamana", "Avatar", 0],
  ["parashuram.jpg", "পরশুরাম অবতার", "Parashurama", "Avatar", 0],
  ["rama.jpg", "রামচন্দ্র অবতার", "Ramachandra", "Avatar", 0],
  ["balaram.jpg", "বলরাম অবতার", "Balarama", "Avatar", 0],
  ["buddha.jpg", "বুদ্ধ অবতার", "Buddha", "Avatar", 0],
  ["kalki.jpg", "কল্কি অবতার", "Kalki", "Avatar", 0],
  ["devis.jpg", "দেবীমূর্তি", "The goddesses", "Yajna", 0],
  ["kali.jpg", "কালী", "Kali", "Yajna", 0],
  ["ganesh.jpg", "গণেশ", "Ganesha", "Yajna", 0],
];

export function seedPhotos(db) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM photos").get().n;
  if (count > 0) return;
  const seedDir = path.join(root, "seed", "photos");
  const insert = db.prepare(
    "INSERT INTO photos (file, caption_bn, caption_en, grp, featured, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  );
  let created = Date.now();
  for (const [file, bn, en, grp, featured] of PHOTOS) {
    const from = path.join(seedDir, file);
    if (!fs.existsSync(from)) continue;
    fs.copyFileSync(from, path.join(uploadDir, file));
    insert.run(file, bn, en, grp, featured, created);
    created += 1;
  }
}
