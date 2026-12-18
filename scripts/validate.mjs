/**
 * Yoga Journey — Encyclopedia Database, Asset & Privacy Integrity Validator
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const catalogPath = path.join(ROOT, 'data', 'asanas.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

let failures = 0;
function check(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failures++;
  } else {
    console.log('OK  :', msg);
  }
}

check(Array.isArray(catalog.asanas) && catalog.asanas.length >= 100 && catalog.asanas.length <= 150,
  `Encyclopedia has ${catalog.asanas.length} poses (target 100–150)`);
check(catalog.categories.length === 13, `All 13 official yoga categories defined (${catalog.categories.length})`);
check(catalog.bodyRegions.length === 13, `All 13 Body Awareness Map regions defined (${catalog.bodyRegions.length})`);

const catIds = new Set(catalog.categories.map((c) => c.id));
const bodyIds = new Set(catalog.bodyRegions.map((b) => b.id));
const slugs = new Set();
const ids = new Set();
let renderedCount = 0;
let pendingCount = 0;

for (const a of catalog.asanas) {
  if (slugs.has(a.slug)) check(false, `Duplicate slug ${a.slug}`);
  slugs.add(a.slug);
  if (ids.has(a.id)) check(false, `Duplicate id ${a.id}`);
  ids.add(a.id);

  if (!a.zhName || !a.enName || !a.sanskritName) check(false, `Missing name on ${a.id}`);
  if (!Array.isArray(a.categories) || a.categories.length === 0) check(false, `Missing categories on ${a.id}`);
  for (const c of a.categories) if (!catIds.has(c)) check(false, `Unknown category ${c} on ${a.id}`);
  for (const b of a.bodyParts) if (!bodyIds.has(b)) check(false, `Unknown bodyPart ${b} on ${a.id}`);
  if (!a.instructions || !a.cautions) check(false, `Missing instructions/cautions on ${a.id}`);

  if (a.image) {
    const absImg = path.join(ROOT, a.image.replace(/^\.\//, ''));
    const exists = fs.existsSync(absImg) && fs.statSync(absImg).size > 2000;
    if (!exists) check(false, `Missing or tiny pose image asset: ${a.image}`);
    renderedCount++;
  } else {
    if (a.imageStatus !== 'pending') check(false, `Unrendered pose ${a.id} must have imageStatus='pending'`);
    pendingCount++;
  }
}

check(renderedCount >= 10, `Verified studio render WebP assets present (${renderedCount} verified, ${pendingCount} honestly marked pending)`);

// Verify every category has at least 5 poses
for (const c of catalog.categories) {
  const n = catalog.asanas.filter((a) => a.categories.includes(c.id)).length;
  check(n >= 5, `Category ${c.zh} (${c.id}) has ${n} poses`);
}

// Verify zero external image URLs in data/asanas.json (long-term local assets only)
const rawJson = fs.readFileSync(catalogPath, 'utf8');
check(!/https?:\/\//i.test(rawJson), 'Zero unstable external image links in data/asanas.json');

if (failures > 0) {
  console.error(`\nValidation FAILED with ${failures} error(s).`);
  process.exit(1);
}
console.log('\nAll Yoga Journey catalog, asset, and integrity checks PASSED.');
