/**
 * Yoga Journey — Next Pending Render Batch Selector (for daily 07:30 Antigravity Automation)
 * Usage: node scripts/next_render_batch.mjs [count=10]
 * Outputs prioritized pending poses so every daily batch renders iconic poses first.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'asanas.json'), 'utf8'));
const limit = Math.max(1, Number(process.argv[2] || 10));

// Priority order for iconic yoga poses before falling back to catalog order
const PRIORITY_SLUGS = [
  'savasana',
  'urdhva-dhanurasana',
  'virabhadrasana-3',
  'utthita-parsvakonasana',
  'natarajasana',
  'garudasana',
  'malasana',
  'vasisthasana',
  'dhanurasana',
  'salamba-sarvangasana',
  'ananda-balasana',
  'supta-matsyendrasana',
  'viparita-karani',
  'sukhasana',
  'marjaryasana-bitilasana',
  'uttanasana',
  'urdhva-mukha-svanasana',
  'halasana',
  'ardha-hanumanasana',
  'utthan-pristhasana',
  'gomukhasana',
  'upavistha-konasana',
  'chaturanga-dandasana',
  'salabhasana',
  'pincha-mayurasana',
  'adho-mukha-vrksasana',
  'janu-sirsasana',
  'parsvottanasana',
  'prasarita-padottanasana',
  'high-lunge',
  'viparita-virabhadrasana',
  'utkata-konasana',
  'skandasana',
  'virasana',
  'vajrasana',
  'padmasana',
  'dandasana',
  'hanumanasana',
  'matsyasana',
  'salamba-bhujangasana',
  'ardha-pincha-mayurasana',
  'uttana-shishosana',
  'supta-baddha-konasana',
  'supta-kapotasana',
  'apana-asana',
];

const prioMap = new Map(PRIORITY_SLUGS.map((s, idx) => [s, idx]));

const pending = catalog.asanas
  .filter((a) => !a.image || a.imageStatus === 'pending')
  .sort((a, b) => {
    const pa = prioMap.has(a.slug) ? prioMap.get(a.slug) : 1000 + (a.order || 999);
    const pb = prioMap.has(b.slug) ? prioMap.get(b.slug) : 1000 + (b.order || 999);
    return pa - pb;
  });

const renderedCount = catalog.asanas.length - pending.length;

if (pending.length === 0) {
  console.log(JSON.stringify({ status: 'ALL_DONE', renderedCount, totalCount: catalog.asanas.length, batch: [] }, null, 2));
  process.exit(0);
}

const batch = pending.slice(0, limit).map((a) => ({
  id: a.id,
  slug: a.slug,
  zhName: a.zhName,
  enName: a.enName,
  sanskritName: a.sanskritName,
  imageAngle: a.imageAngle,
  renderPrompt: a.renderPrompt,
}));

console.log(JSON.stringify({
  status: 'PENDING',
  renderedCount,
  remainingCount: pending.length,
  totalCount: catalog.asanas.length,
  referenceImage: path.join(ROOT, 'assets', 'poses', 'tadasana.webp'),
  batch,
}, null, 2));
