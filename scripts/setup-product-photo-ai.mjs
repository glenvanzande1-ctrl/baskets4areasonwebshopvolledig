// Download the pinned browser runtime at build time, then serve it locally.
// No npm dependencies are installed into the shop's own dependency tree.
import { mkdtemp, mkdir, cp, readdir, rm, access, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "esbuild";
const out = resolve("public/product-photo-ai");
const marker = join(out, ".ready-3.8.1");
try { await access(marker); process.exit(0); } catch {}
const temp = await mkdtemp(join(tmpdir(), "product-photo-ai-"));
try {
  const result = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", [
    "install", "--prefix", temp, "--no-audit", "--no-fund", "--ignore-scripts", "--save-exact", "--fetch-retries=1", "--fetch-timeout=60000", "@huggingface/transformers@3.8.1",
  ], { stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) throw new Error("AI-runtime installeren mislukt.");
  const dist = join(temp, "node_modules", "@huggingface", "transformers", "dist");
  const ort = join(temp, "node_modules", "onnxruntime-web", "dist");
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const dir of [ort, dist]) {
    for (const name of await readdir(dir)) {
      if (/^ort-wasm.*\.(wasm|mjs)$/.test(name)) await cp(join(dir, name), join(out, name));
    }
  }
  await build({ entryPoints: [join(dist,"transformers.web.min.js")], bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true, outfile: join(out,"transformers.web.min.js") });
  await access(join(out,"transformers.web.min.js"));
  await writeFile(marker,"3.8.1");
  console.log("AI-runtime voor productfoto's beschikbaar.");
} finally { await rm(temp, { recursive: true, force: true }); }
