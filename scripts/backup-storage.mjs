// Downloads every file from every Supabase Storage bucket into ./backup/storage/<bucket>/...
// Used by .github/workflows/backup.yml. Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const out = "backup/storage";

async function walk(bucket, prefix) {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) files.push(...(await walk(bucket, path))); // folder
      else files.push(path);
    }
    if (data.length < 1000) break;
  }
  return files;
}

const { data: buckets, error } = await supabase.storage.listBuckets();
if (error) throw error;
let count = 0;
for (const b of buckets) {
  const paths = await walk(b.name, "");
  for (const p of paths) {
    const { data, error: dlErr } = await supabase.storage.from(b.name).download(p);
    if (dlErr) {
      console.warn(`skip ${b.name}/${p}: ${dlErr.message}`);
      continue;
    }
    const dest = join(out, b.name, p);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await data.arrayBuffer()));
    count++;
  }
  console.log(`${b.name}: ${paths.length} files`);
}
console.log(`Downloaded ${count} files`);
