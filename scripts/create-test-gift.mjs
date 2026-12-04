import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SKU = "KAY-TEST-100";
const SLUG = "kay-test-gift-100";
const HOURS = 2;
const TARGET = 100;

function loadEnv(path) {
  const env = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[trimmed.slice(0, eq).trim()] = value;
  }
  return env;
}

function clientPrice(vendorPrice, tiers) {
  const tier =
    tiers.find(
      (item) =>
        vendorPrice >= item.minPrice &&
        (item.maxPrice == null || vendorPrice <= item.maxPrice),
    ) ?? tiers[tiers.length - 1];
  return Math.round(vendorPrice * (1 + tier.rate) + tier.flatFee);
}

const env = loadEnv(new URL("../.env.local", import.meta.url));
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing Supabase URL or service role key in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data: tierRows, error: tierError } = await supabase
  .from("pricing_markup_tiers")
  .select("min_price, max_price, rate, flat_fee, active")
  .eq("active", true)
  .order("min_price", { ascending: true });
if (tierError) {
  console.error(tierError.message);
  process.exit(1);
}

const tiers = (tierRows ?? []).map((row) => ({
  minPrice: Number(row.min_price ?? 0),
  maxPrice: row.max_price == null ? null : Number(row.max_price),
  rate: Number(row.rate ?? 0),
  flatFee: Number(row.flat_fee ?? 0),
}));
if (tiers.length === 0) tiers.push({ minPrice: 0, maxPrice: null, rate: 0.15, flatFee: 0 });

let base = 1;
let shelf = clientPrice(base, tiers);
for (let price = 1; price <= TARGET; price += 1) {
  const next = clientPrice(price, tiers);
  if (Math.abs(next - TARGET) < Math.abs(shelf - TARGET)) {
    base = price;
    shelf = next;
  }
  if (next === TARGET) break;
}

const expiresAt = new Date(Date.now() + HOURS * 60 * 60 * 1000).toISOString();
const row = {
  sku: SKU,
  name: "Kay Test Gift",
  slug: SLUG,
  description:
    "A temporary ₦100 gift for checkout testing. It leaves the shop two hours after it was added.",
  brand: "Kay Stores",
  price: base,
  compare_at_price: null,
  images: ["/images/kay-hero-luxury-box.png"],
  specs: { test_expires_at: expiresAt },
  occasions: ["birthday"],
  recipients: ["for-her", "for-him"],
  collections: [],
  tags: ["test-gift"],
  in_stock: true,
  stock_quantity: 20,
  status: "live",
  segment: "gifting",
  vendor_id: null,
  vendor_original_price: base,
  product_type: "Gift",
  master_category: "Gifts",
  shipping_weight_kg: 0.2,
  shipping_length_cm: 15,
  shipping_width_cm: 10,
  shipping_height_cm: 5,
  search_keywords: ["test", "gift", "kay test gift"],
};

const { data, error } = await supabase
  .from("products")
  .upsert(row, { onConflict: "sku" })
  .select("id, slug, price, status")
  .single();

if (error) {
  console.error(error.message);
  process.exit(1);
}

console.log(
  JSON.stringify({
    id: data.id,
    slug: data.slug,
    storedPrice: data.price,
    shelfPrice: shelf,
    status: data.status,
    expiresAt,
  }),
);
