#!/usr/bin/env node
'use strict';

/*
 * Valida que las referencias a assets existan (sensible a mayusculas/minusculas)
 * y que cada imagen de producto tenga sus variantes -400 y -800 usadas por srcset.
 * Uso: npm run check:assets
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const problems = [];

const files = new Set();
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile()) files.add(path.relative(root, full).replace(/\\/g, '/'));
  }
}
walk(path.join(root, 'assets'));

const lower = new Map();
for (const file of files) {
  const key = file.toLowerCase();
  if (!lower.has(key)) lower.set(key, file);
}

const refs = new Set();
for (const name of ['index.html', 'data.js']) {
  const text = fs.readFileSync(path.join(root, name), 'utf8');
  for (const m of text.matchAll(/assets\/[A-Za-z0-9._\-\/]+\.(?:webp|woff2)/g)) refs.add(m[0]);
}

function requireExact(file, context) {
  if (files.has(file)) return;
  const alt = lower.get(file.toLowerCase());
  if (alt) problems.push(file + ': no existe con ese uso de mayusculas (en disco: ' + alt + ') [' + context + ']');
  else problems.push(file + ': no existe [' + context + ']');
}

for (const ref of refs) requireExact(ref, 'referencia');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), sandbox, { timeout: 2000 });
const products = sandbox.window.PRODUCTS;

if (!Array.isArray(products) || !products.length) {
  problems.push('data.js: window.PRODUCTS no es una lista con productos');
} else {
  for (const product of products) {
    const images = Array.isArray(product.images) ? product.images : [];
    if (!images.length) {
      problems.push('data.js: producto sin imagenes (' + (product.handle || product.title || '?') + ')');
      continue;
    }
    for (const image of images) {
      if (!/\.webp$/i.test(image)) continue;
      const base = image.replace(/\.webp$/i, '');
      requireExact(base + '-400.webp', 'variante srcset');
      requireExact(base + '-800.webp', 'variante srcset');
    }
  }
}

if (problems.length) {
  console.error('Se encontraron ' + problems.length + ' problema(s) de assets:');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('OK: ' + refs.size + ' referencias y ' + products.length + ' productos con variantes -400/-800.');
