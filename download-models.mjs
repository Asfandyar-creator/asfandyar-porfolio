import fs from 'fs';
import path from 'path';

const targetDir = path.join(process.cwd(), 'public', 'bake');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const bakeFiles = [
  "lightmap-0.ktx2?v=1794787369",
  "lightmask-0.ktx2?v=1794787369",
  "rug-contact.webp"
];

async function downloadBake() {
  console.log("🚀 Downloading lightmaps and textures...");
  for (const file of bakeFiles) {
    const cleanName = file.split("?")[0];
    const url = `https://www.raomuhammadhamza.tech/bake/${file}`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const buffer = await res.arrayBuffer();
        fs.writeFileSync(path.join(targetDir, cleanName), Buffer.from(buffer));
        console.log(`✔ Downloaded: ${cleanName} (${(buffer.byteLength / 1024).toFixed(1)} KB)`);
      } else {
        console.log(`❌ Failed: ${cleanName} (Status: ${res.status})`);
      }
    } catch (e) {
      console.log(`❌ Error: ${cleanName}`, e.message);
    }
  }
  console.log("🎉 All lightmaps ready in public/bake/ !");
}

downloadBake();