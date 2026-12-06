import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";

const execFileAsync = promisify(execFile);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(scriptDir, "..");
const envFile = path.join(appDir, ".env.local");

function readEnv(content) {
  const result = {};

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);

    if (!match || match[1].startsWith("#")) continue;

    result[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }

  return result;
}

async function main() {
  console.log("\n========== KAMPONG TENGA ANDROID ICON ==========\n");

  const env = readEnv(await fs.readFile(envFile, "utf8"));
  const projectId = env.VITE_FIREBASE_PROJECT_ID;
  const apiKey = env.VITE_FIREBASE_API_KEY;

  if (!projectId || !apiKey) {
    throw new Error("Firebase Project ID atau API Key tidak ditemukan.");
  }

  const firestoreUrl =
    `https://firestore.googleapis.com/v1/projects/${projectId}` +
    `/databases/(default)/documents/settings/appAppearance?key=${apiKey}`;

  console.log("1. Membaca konfigurasi ikon dari Firestore...");

  const response = await fetch(firestoreUrl);

  if (!response.ok) {
    throw new Error(`Firestore gagal dibaca: HTTP ${response.status}`);
  }

  const document = await response.json();
  const iconUrl = document.fields?.androidIconUrl?.stringValue;

  if (!iconUrl) {
    throw new Error("androidIconUrl kosong.");
  }

  const parsedUrl = new URL(iconUrl);

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "res.cloudinary.com"
  ) {
    throw new Error("URL ikon bukan URL HTTPS Cloudinary yang valid.");
  }

  console.log("   URL ikon berhasil ditemukan.");

  console.log("2. Mengunduh gambar menggunakan curl.exe...");

  const downloadPath = path.join(
    os.tmpdir(),
    `kampong-tenga-icon-${process.pid}.png`
  );

  let imageBuffer;

  try {
    await execFileAsync("curl.exe", [
      "-fL",
      "--tlsv1.2",
      "--connect-timeout", "20",
      "--max-time", "120",
      "-o", downloadPath,
      iconUrl,
    ]);

    imageBuffer = await fs.readFile(downloadPath);
  } finally {
    await fs.rm(downloadPath, { force: true }).catch(() => {});
  }

  if (!imageBuffer?.length) {
    throw new Error("File ikon hasil unduhan kosong.");
  }

  console.log(`   Berhasil mengunduh ${(imageBuffer.length / 1024).toFixed(1)} KB.`);

  const metadata = await sharp(imageBuffer).rotate().metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error("Format atau ukuran gambar ikon tidak valid.");
  }

  if (!["png", "jpeg", "webp"].includes(metadata.format)) {
    throw new Error(`Format gambar tidak didukung: ${metadata.format}`);
  }

  console.log(`   Ukuran sumber: ${metadata.width} x ${metadata.height}`);

  const resourceDir = path.join(
    appDir,
    "android",
    "app",
    "src",
    "main",
    "res"
  );

  const backgroundXml = await fs.readFile(
    path.join(resourceDir, "values", "ic_launcher_background.xml"),
    "utf8"
  );

  const backgroundMatch = backgroundXml.match(/#[0-9a-fA-F]{6,8}/);
  const backgroundColor = backgroundMatch?.[0] ?? "#FFFFFF";

  const densities = [
    { name: "mipmap-mdpi", legacy: 48, adaptive: 108 },
    { name: "mipmap-hdpi", legacy: 72, adaptive: 162 },
    { name: "mipmap-xhdpi", legacy: 96, adaptive: 216 },
    { name: "mipmap-xxhdpi", legacy: 144, adaptive: 324 },
    { name: "mipmap-xxxhdpi", legacy: 192, adaptive: 432 },
  ];

  console.log("3. Membuat ikon launcher Android...");

  for (const density of densities) {
    const outputDir = path.join(resourceDir, density.name);

    await fs.mkdir(outputDir, { recursive: true });

    const logoSize = Math.round(density.adaptive * 0.66);

    const adaptiveLogo = await sharp(imageBuffer)
      .rotate()
      .resize(logoSize, logoSize, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    const adaptiveIcon = await sharp({
      create: {
        width: density.adaptive,
        height: density.adaptive,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: adaptiveLogo, gravity: "centre" }])
      .png()
      .toBuffer();

    await fs.writeFile(
      path.join(outputDir, "ic_launcher_foreground.png"),
      adaptiveIcon
    );

    const legacyLogoSize = Math.round(density.legacy * 0.78);

    const legacyLogo = await sharp(imageBuffer)
      .rotate()
      .resize(legacyLogoSize, legacyLogoSize, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    const legacyIcon = await sharp({
      create: {
        width: density.legacy,
        height: density.legacy,
        channels: 4,
        background: backgroundColor,
      },
    })
      .composite([{ input: legacyLogo, gravity: "centre" }])
      .png()
      .toBuffer();

    await fs.writeFile(path.join(outputDir, "ic_launcher.png"), legacyIcon);
    await fs.writeFile(path.join(outputDir, "ic_launcher_round.png"), legacyIcon);

    console.log(`   Selesai: ${density.name}`);
  }

  console.log("\n4. Sinkronisasi ikon selesai.");
  console.log("   XML adaptive icon tetap dipertahankan.");
  console.log("\nIKON ANDROID BERHASIL DIPERBARUI.\n");
}

main().catch((error) => {
  console.error("\nSINKRONISASI IKON GAGAL:");
  console.error(error.message);
  process.exitCode = 1;
});
