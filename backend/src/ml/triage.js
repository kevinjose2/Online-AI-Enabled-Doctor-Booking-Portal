// Runs the small neural network trained in /ml. No AI service and no ML library is needed.
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const model = JSON.parse(read('./triage-model.json'));
const { labels, buckets, dim, vec, heads, hidden, scales } = model;

// Row 0 is a zero vector for words that are not in the list.
const wordRow = new Map(read('./words.txt').toString().split('\n').map((word, i) => [word, i + 1]));
const wordBytes = read('./vectors.bin');
const wordVectors = new Int8Array(wordBytes.buffer, wordBytes.byteOffset, wordBytes.length);

const packed = Buffer.from(model.weights, 'base64');
let position = 0;
const take = (length) => new Int8Array(packed.buffer, packed.byteOffset + (position += length) - length, length);
const attention = take(heads * vec);
const embeddings = take(buckets * dim);
const hiddenWeights = take(hidden * (vec * heads + dim));
const outWeights = take((labels.length + 1) * hidden);

// Clear emergency wording is always reported, whatever the network says.
const RED_FLAGS = [
  /\b(suicid\w*|kill(ing)? myself|end(ing)? my life|want to die|hurt(ing)? myself|harm(ing)? myself)\b/,
  /\b(cant|cannot|can not|can hardly|can barely|trouble|struggl\w+ to|not able to) (breathe|breathing|get (any )?air)\b/,
  /\b(unconscious|not responding|not breathing|stopped breathing|overdose|poisoned|anaphyla\w+|stroke symptoms)\b/,
  /\b(severe|strong|crushing|sudden) chest (pain|pressure)\b/,
  /\bchest pain\b.*\b(arm|jaw|sweat\w*|breath\w*)\b/,
  /\b(cough\w*|vomit\w*|throw\w*) up blood\b|\bvomiting blood\b/,
];

/** FNV-1a hash, the same as in ml/features.py. Grams are plain ASCII. */
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

const clean = (text) => text.toLowerCase().replace(/['’]/g, '');
const wordsOf = (text) => clean(text).match(/[a-z0-9]+/g) ?? [];

function features(words) {
  const grams = words.map((w) => `w:${w}`);
  for (let i = 1; i < words.length; i++) grams.push(`b:${words[i - 1]}_${words[i]}`);
  for (const word of words) {
    const padded = `<${word}>`;
    for (const n of [3, 4]) {
      for (let i = 0; i + n <= padded.length; i++) grams.push(`c:${padded.slice(i, i + n)}`);
    }
  }
  return grams.length ? grams.map((g) => hash(g) % buckets) : [0];
}

function softmax(values) {
  const max = Math.max(...values);
  const exps = values.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

/** output = weights * input + bias, with weights stored as 8-bit integers. */
function linear(weights, scale, bias, input) {
  return bias.map((b, row) => {
    let sum = 0;
    for (let i = 0; i < input.length; i++) sum += weights[row * input.length + i] * input[i];
    return sum * scale + b;
  });
}

/** Raw network output for a list of words. */
export function predict(words) {
  const input = new Float64Array(vec * heads + dim);

  // 1. Meaning: pretrained word vectors, weighted by attention.
  const rows = words.map((w) => wordRow.get(w) ?? 0).filter(Boolean);
  for (let h = 0; rows.length && h < heads; h++) {
    const scores = rows.map((row) => {
      let sum = 0;
      for (let i = 0; i < vec; i++) sum += attention[h * vec + i] * wordVectors[(row - 1) * vec + i];
      return (sum * scales.attention) / 127;
    });
    softmax(scores).forEach((weight, k) => {
      for (let i = 0; i < vec; i++) input[h * vec + i] += (weight * wordVectors[(rows[k] - 1) * vec + i]) / 127;
    });
  }

  // 2. Spelling: average of the learned word-part embeddings.
  const ids = features(words);
  for (const id of ids) {
    for (let i = 0; i < dim; i++) input[vec * heads + i] += (embeddings[id * dim + i] * scales.emb) / ids.length;
  }

  const layer = linear(hiddenWeights, scales.hidden, model.hiddenBias, input).map((v) => Math.max(0, v));
  const out = linear(outWeights, scales.out, model.outBias, layer);
  const urgency = out.pop();
  return { probs: softmax(out.map((v) => v / model.temperature)), urgent: 1 / (1 + Math.exp(-urgency)) };
}

/**
 * Suggests a specialty. `confident` is false when the network should not be trusted with this text.
 * `because` lists the words that mattered most: the ones whose removal lowers the probability.
 */
export function triage(text) {
  const words = wordsOf(text);
  const { probs, urgent } = predict(words);
  const confidence = Math.max(...probs);
  const best = probs.indexOf(confidence);
  const because = words
    .map((word, i) => ({ word, drop: confidence - predict(words.toSpliced(i, 1)).probs[best] }))
    .filter(({ word, drop }) => word.length > 2 && drop > 0.03)
    .sort((a, b) => b.drop - a.drop)
    .map(({ word }) => word);

  return {
    specialty: labels[best],
    confidence,
    confident: confidence >= model.threshold,
    urgent: urgent >= model.urgentThreshold || RED_FLAGS.some((rule) => rule.test(clean(text))),
    because: [...new Set(because)].slice(0, 3),
  };
}

export { wordsOf };
