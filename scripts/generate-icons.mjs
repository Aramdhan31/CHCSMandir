import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

/**
 * Tab / bookmark icon: red Om logo only (not the mandir photo).
 * Social share preview: mandir interior → opengraph-image.jpg
 */
const logoNav = path.join(root, "public", "logo-nav.png");
const logoMaster = path.join(root, "public", "logo.png");
/** Optional dedicated Om art; ignored if it looks like a photo (overwritten by mistake). */
const faviconPreferred = path.join(root, "public", "favicon.png");

const OG_PHOTO_CANDIDATES = [
  path.join(root, "public", "temple-interior.jpg"),
  path.join(root, "public", "temple-main-hall-2.jpg"),
  path.join(root, "public", "temple-main-hall-1.jpg"),
];

/** Output sizes — large sources look sharper on HiDPI tabs / home screen. */
const TAB_ICON = 256;
const APPLE_ICON = 512;
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
/** Scale art up before fitting (logo-derived assets are sparse). */
const ZOOM_LOGO = 1.62;
const ZOOM_FAVICON = 1.12;

/** Looser than logo script — rescaled favicons blur edges; peel fringe / leftover plate. */
const ICON_PEEL_TOLERANCE = 58;

/**
 * Iterative edge flood (same idea as knockout-logo-background) on final RGBA buffer.
 */
function peelIconFringe(data, w, h) {
  const ch = 4;
  function tolSquared(plate) {
    const lum = 0.299 * plate[0] + 0.587 * plate[1] + 0.114 * plate[2];
    let t = ICON_PEEL_TOLERANCE;
    if (lum > 200) t = Math.max(t, 88);
    else if (lum < 40) t = Math.max(t, 72);
    return t * t;
  }
  function matches(r, g, b, plate, t2) {
    const dr = r - plate[0];
    const dg = g - plate[1];
    const db = b - plate[2];
    return dr * dr + dg * dg + db * db <= t2;
  }

  const maxPasses = 28;
  for (let pass = 0; pass < maxPasses; pass++) {
    let er = 0,
      eg = 0,
      eb = 0,
      nEdge = 0;
    for (let x = 0; x < w; x++) {
      for (const y of [0, h - 1]) {
        const i = (y * w + x) * ch;
        if (data[i + 3] < 12) continue;
        er += data[i];
        eg += data[i + 1];
        eb += data[i + 2];
        nEdge++;
      }
    }
    for (let y = 1; y < h - 1; y++) {
      for (const x of [0, w - 1]) {
        const i = (y * w + x) * ch;
        if (data[i + 3] < 12) continue;
        er += data[i];
        eg += data[i + 1];
        eb += data[i + 2];
        nEdge++;
      }
    }

    if (nEdge === 0) break;

    const plate = [er / nEdge, eg / nEdge, eb / nEdge];
    const t2 = tolSquared(plate);

    const seen = new Uint8Array(w * h);
    const qx = [];
    const qy = [];

    function enqueue(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (seen[idx]) return;
      const p = idx * ch;
      if (data[p + 3] < 12) return;
      if (!matches(data[p], data[p + 1], data[p + 2], plate, t2)) return;
      seen[idx] = 1;
      qx.push(x);
      qy.push(y);
    }

    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    let removed = 0;
    let qi = 0;
    while (qi < qx.length) {
      const x = qx[qi];
      const y = qy[qi];
      qi++;
      const i = (y * w + x) * ch;
      data[i + 3] = 0;
      removed++;
      enqueue(x + 1, y);
      enqueue(x - 1, y);
      enqueue(x, y + 1);
      enqueue(x, y - 1);
    }

    if (removed === 0) break;
  }

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 18) data[i + 3] = 0;
  }
}

/**
 * Remove grey/white checkerboard and neutral margins (edge flood through low-chroma pixels only).
 */
function peelAchromaticBackdrop(data, w, h) {
  const ch = 4;
  function isBackdrop(r, g, b) {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    if (mx - mn > 36) return false;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 22) return false;
    return true;
  }

  const seen = new Uint8Array(w * h);
  const qx = [];
  const qy = [];

  function enqueue(x, y) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (seen[idx]) return;
    const p = idx * ch;
    if (data[p + 3] < 14) return;
    if (!isBackdrop(data[p], data[p + 1], data[p + 2])) return;
    seen[idx] = 1;
    qx.push(x);
    qy.push(y);
  }

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  let qi = 0;
  while (qi < qx.length) {
    const x = qx[qi];
    const y = qy[qi];
    qi++;
    const i = (y * w + x) * ch;
    data[i + 3] = 0;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 18) data[i + 3] = 0;
  }
}

async function achromaticPeelBuffer(buf) {
  const { data, info } = await sharp(buf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== 4) return buf;
  peelAchromaticBackdrop(data, info.width, info.height);
  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

/** True if favicon.png is still the Om graphic (has transparency), not a photo overwrite. */
async function faviconLooksLikeLogo(filePath) {
  try {
    const m = await sharp(filePath).ensureAlpha().metadata();
    if (!m.hasAlpha) return false;
    const { data, info } = await sharp(filePath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let transparent = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 12) transparent++;
    }
    const ratio = transparent / (info.width * info.height);
    // Om logo has lots of clear background; photos are fully opaque.
    return ratio > 0.08;
  } catch {
    return false;
  }
}

async function resolveIconSource() {
  // Prefer the Om logo assets for tab/bookmark icons (never mandir photos).
  if (fs.existsSync(logoNav))
    return { path: logoNav, label: "public/logo-nav.png", kind: "logo" };
  if (fs.existsSync(logoMaster))
    return { path: logoMaster, label: "public/logo.png", kind: "logo" };
  if (fs.existsSync(faviconPreferred) && (await faviconLooksLikeLogo(faviconPreferred))) {
    return {
      path: faviconPreferred,
      label: "public/favicon.png",
      kind: "favicon",
    };
  }
  return null;
}

function resolveOgPhoto() {
  for (const p of OG_PHOTO_CANDIDATES) {
    if (fs.existsSync(p)) {
      return {
        path: p,
        label: path.relative(root, p).replace(/\\/g, "/"),
      };
    }
  }
  return null;
}

async function prepareZoomedSource(buf, zoom) {
  const trimmed = await sharp(buf).ensureAlpha().trim({ threshold: 8 }).png().toBuffer();
  const m = await sharp(trimmed).metadata();
  if (!m.width || !m.height) return trimmed;
  const w = Math.max(1, Math.round(m.width * zoom));
  const h = Math.max(1, Math.round(m.height * zoom));
  return sharp(trimmed)
    .resize(w, h, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();
}

/** Deep temple brown — solid tile so Google’s tiny favicon stays readable (not a hollow PNG). */
const ICON_TILE_BG = { r: 42, g: 24, b: 16, alpha: 255 };

async function writeIcon(sourceBuf, size, outPath, { solid = false } = {}) {
  const bg = solid
    ? { r: ICON_TILE_BG.r, g: ICON_TILE_BG.g, b: ICON_TILE_BG.b, alpha: 1 }
    : { r: 0, g: 0, b: 0, alpha: 0 };

  const { data, info } = await sharp(sourceBuf)
    .resize(size, size, {
      fit: "contain",
      position: "centre",
      background: bg,
      kernel: sharp.kernel.lanczos3,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (!solid) peelIconFringe(data, info.width, info.height);

  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

/** 1200×630 mandir photo for Facebook / WhatsApp / X link previews. */
async function writeOpenGraphImage(photoPath, outPath) {
  await sharp(photoPath)
    .rotate()
    .resize(OG_WIDTH, OG_HEIGHT, {
      fit: "cover",
      position: "attention",
      kernel: sharp.kernel.lanczos3,
    })
    .modulate({ saturation: 1.05, brightness: 1.02 })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(outPath);
}

async function main() {
  const src = await resolveIconSource();
  if (!src) {
    console.log(
      "Favicon: skipped (no public/logo-nav.png or logo.png). Run npm run logo first if needed.",
    );
  } else {
    let raw = await sharp(src.path).ensureAlpha().png().toBuffer();
    if (src.kind === "favicon") {
      raw = await achromaticPeelBuffer(raw);
    }

    const zoom = src.kind === "favicon" ? ZOOM_FAVICON : ZOOM_LOGO;
    const zoomed = await prepareZoomedSource(raw, zoom);

    const iconOut = path.join(root, "src", "app", "icon.png");
    const appleOut = path.join(root, "src", "app", "apple-icon.png");
    const publicFav = path.join(root, "public", "favicon.png");
    const publicIcon = path.join(root, "public", "icon.png");
    const publicApple = path.join(root, "public", "apple-icon.png");
    const fav48 = path.join(root, "public", "favicon-48.png");

    // Solid deep tile for Google SERP favicon (transparent Om reads as a blue globe).
    await writeIcon(zoomed, TAB_ICON, iconOut, { solid: true });
    await writeIcon(zoomed, APPLE_ICON, appleOut, { solid: true });
    await writeIcon(zoomed, TAB_ICON, publicFav, { solid: true });
    await writeIcon(zoomed, TAB_ICON, publicIcon, { solid: true });
    await writeIcon(zoomed, APPLE_ICON, publicApple, { solid: true });
    await writeIcon(zoomed, 48, fav48, { solid: true });

    console.log(
      `Tab/bookmark icons: icon.png + apple-icon.png + public favicons from ${src.label} (zoom ${zoom}×, solid tile) — Om logo`,
    );
  }

  const og = resolveOgPhoto();
  if (og) {
    const ogOut = path.join(root, "src", "app", "opengraph-image.jpg");
    const twOut = path.join(root, "src", "app", "twitter-image.jpg");
    const publicOg = path.join(root, "public", "og-share.jpg");
    await writeOpenGraphImage(og.path, ogOut);
    await writeOpenGraphImage(og.path, twOut);
    await writeOpenGraphImage(og.path, publicOg);
    console.log(
      `Social preview: opengraph-image.jpg + twitter-image.jpg + public/og-share.jpg (${OG_WIDTH}×${OG_HEIGHT}) from ${og.label}`,
    );
  } else {
    console.log("Social preview: skipped (no mandir photo under public/).");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
