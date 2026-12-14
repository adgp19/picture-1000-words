import sharp from "sharp";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Reject a GPS IFD pointer in either byte order. Orientation alone is safe.
function hasGps(exif) {
  if (!exif) return false;
  const start = exif.toString("ascii", 0, 4) === "Exif" ? 6 : 0;
  const little = exif.toString("ascii", start, start + 2) === "II";
  const directory = start + (little ? exif.readUInt32LE(start + 4) : exif.readUInt32BE(start + 4));
  const short = offset => little ? exif.readUInt16LE(offset) : exif.readUInt16BE(offset);
  const count = short(directory);
  for (let i = 0; i < count; i++) {
    if (short(directory + 2 + i * 12) === 0x8825) return true;
  }
  return false;
}

const root = fileURLToPath(new URL("../public/", import.meta.url));
for (const name of readdirSync(root, { recursive: true })) {
  if (!/\.(jpe?g|png|webp|avif)$/i.test(name)) continue;
  const metadata = await sharp(join(root, name)).metadata();
  if (hasGps(metadata.exif) || /GPSLatitude|GPSLongitude|exif:GPS/i.test(metadata.xmp?.toString() ?? "")) {
    throw new Error("Remove GPS metadata before publishing " + name);
  }
}
