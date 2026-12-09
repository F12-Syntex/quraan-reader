/**
 * Downloads the self-hosted Quran fonts from the Quran Foundation font CDN into public/fonts.
 * Skips files that already exist and look valid (wOF2 magic, > 5 KB). Concurrency 8, retries.
 */
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";

const ORIGIN = "https://verses.quran.foundation";
const ROOT = join(process.cwd(), "public", "fonts");
const CONCURRENCY = 8;
const RETRIES = 5;
const MIN_BYTES = 5 * 1024;

interface Job {
  src: string;
  dest: string;
}

function jobs(): Job[] {
  const list: Job[] = [];
  for (let n = 1; n <= 604; n++) {
    list.push({ src: `/fonts/quran/hafs/v2/woff2/p${n}.woff2`, dest: `qpc-v2/p${n}.woff2` });
    list.push({ src: `/fonts/quran/hafs/v4/colrv1/woff2/p${n}.woff2`, dest: `tajweed-v4/p${n}.woff2` });
  }
  list.push(
    {
      src: "/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2",
      dest: "uthmanic-hafs/UthmanicHafs1Ver18.woff2",
    },
    {
      src: "/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2",
      dest: "indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2",
    },
    { src: "/fonts/quran/surah-names/v1/sura_names.woff2", dest: "surah-names/sura_names.woff2" },
  );
  return list;
}

function isValid(buf: Uint8Array): boolean {
  return (
    buf.byteLength > MIN_BYTES &&
    buf[0] === 0x77 && // w
    buf[1] === 0x4f && // O
    buf[2] === 0x46 && // F
    buf[3] === 0x32 // 2
  );
}

async function existsValid(path: string): Promise<boolean> {
  try {
    return isValid(new Uint8Array(await readFile(path)));
  } catch {
    return false;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(job: Job): Promise<"skipped" | "fetched"> {
  const dest = join(ROOT, job.dest);
  if (await existsValid(dest)) return "skipped";
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await sleep(500 * 2 ** (attempt - 1));
    try {
      const res = await fetch(ORIGIN + job.src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      if (!isValid(buf)) throw new Error(`invalid woff2 (${buf.byteLength} bytes)`);
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest + ".tmp", buf);
      await rename(dest + ".tmp", dest);
      return "fetched";
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`${job.src}: ${String(lastError)}`);
}

async function main(): Promise<void> {
  const queue = jobs();
  let fetched = 0;
  let skipped = 0;
  const failures: string[] = [];
  let next = 0;
  async function worker(): Promise<void> {
    while (next < queue.length) {
      const job = queue[next++];
      try {
        const r = await download(job);
        if (r === "fetched") fetched++;
        else skipped++;
      } catch (e) {
        failures.push(String(e));
      }
      const done = fetched + skipped + failures.length;
      if (done % 100 === 0) console.log(`${done}/${queue.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`fonts: ${fetched} fetched, ${skipped} already valid, ${failures.length} failed`);
  if (failures.length) {
    for (const f of failures) console.error(f);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
