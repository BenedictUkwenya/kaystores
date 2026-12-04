import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const res = await fetch(
  `${url}/rest/v1/products?status=eq.live&select=name,slug,images,master_category,product_type,collections&limit=200`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } },
);
const rows = await res.json();
if (!Array.isArray(rows)) {
  console.log("error", res.status, JSON.stringify(rows).slice(0, 200));
  process.exit(1);
}
for (const r of rows) {
  const img = Array.isArray(r.images) ? r.images[0] : r.images;
  console.log([r.name, r.master_category, r.product_type, (r.collections || []).join("|"), typeof img === "string" ? img : JSON.stringify(img)].join(" ;; "));
}
