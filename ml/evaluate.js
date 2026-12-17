// Benchmark on ml/testset.json. Run: node ml/evaluate.js   (add ANTHROPIC_API_KEY to compare with Claude)
import { readFileSync } from 'node:fs';
import { createSuggester } from '../backend/src/ai.js';
import { triage, wordsOf } from '../backend/src/ml/triage.js';

const rows = JSON.parse(readFileSync(new URL('./testset.json', import.meta.url)));
const percent = (list, test) => `${Math.round((100 * list.filter(test).length) / list.length)}% (${list.filter(test).length}/${list.length})`;

/** Simple comparison: count typical words of each specialty. */
const KEYWORDS = {
  Cardiology: ['heart', 'chest', 'pulse', 'blood', 'pressure', 'palpitations'],
  Dermatology: ['skin', 'rash', 'mole', 'acne', 'itchy', 'itching', 'hair', 'nail'],
  Neurology: ['headache', 'migraine', 'numb', 'numbness', 'dizzy', 'memory', 'seizure'],
  Orthopaedics: ['knee', 'back', 'hip', 'shoulder', 'joint', 'joints', 'bone', 'ankle'],
  Paediatrics: ['baby', 'child', 'son', 'daughter', 'newborn', 'toddler', 'kid'],
  Gynaecology: ['period', 'periods', 'pregnant', 'pregnancy', 'breast', 'pill', 'menopause'],
  ENT: ['ear', 'ears', 'nose', 'throat', 'tonsils', 'hearing', 'sinus'],
  Ophthalmology: ['eye', 'eyes', 'vision', 'glasses', 'lenses', 'eyelid'],
  Psychiatry: ['anxiety', 'panic', 'depressed', 'depression', 'sad', 'stress', 'burnout'],
};
function keywords(text) {
  const words = wordsOf(text);
  const hits = Object.entries(KEYWORDS).map(([name, list]) => [name, words.filter((w) => list.includes(w)).length]);
  const [name, count] = hits.sort((a, b) => b[1] - a[1])[0];
  return { specialty: count ? name : 'General Practice', urgent: false, confident: true };
}

const methods = { 'Keyword list': keywords, 'Own neural network': triage };
const claude = createSuggester({ apiKey: process.env.ANTHROPIC_API_KEY, model: process.env.AI_MODEL || 'claude-haiku-5-5' });
if (claude) methods.Claude = async (text) => ({ ...(await claude(text)), confident: true });

for (const [name, method] of Object.entries(methods)) {
  const start = performance.now();
  const results = [];
  for (const row of rows) results.push({ ...row, got: await method(row.text) });
  const ms = (performance.now() - start) / rows.length;
  const normal = results.filter((r) => r.specialty && !r.urgent);
  const sure = normal.filter((r) => r.got.confident);
  const offTopic = results.filter((r) => !r.specialty);
  console.log(`\n${name}`);
  console.log(`  correct specialty            ${percent(normal, (r) => r.got.specialty === r.specialty)}`);
  if (name === 'Own neural network') {
    console.log(`  answers when confident       ${percent(normal, (r) => r.got.confident)}`);
    console.log(`  correct when confident       ${percent(sure, (r) => r.got.specialty === r.specialty)}`);
    console.log(`  off-topic text not answered  ${percent(offTopic, (r) => !r.got.confident)}`);
  }
  console.log(`  emergencies found            ${percent(results.filter((r) => r.urgent), (r) => r.got.urgent)}`);
  console.log(`  false alarms                 ${percent(normal, (r) => r.got.urgent)}`);
  console.log(`  time per text                ${ms.toFixed(1)} ms`);
  if (process.argv.includes('--errors')) {
    for (const r of results.filter((r) => r.specialty && (r.urgent !== r.got.urgent || r.got.specialty !== r.specialty))) {
      console.log('   ', r.text, '->', r.got.specialty, r.got.urgent ? '(urgent)' : '');
    }
  }
}
