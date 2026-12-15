#!/usr/bin/env node
'use strict';

/*
 * Valida que los archivos de texto del sitio esten en UTF-8 limpio.
 * Uso: npm run check:encoding  (o node scripts/check-encoding.js)
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const allowedExt = new Set(['.html', '.js', '.cjs', '.mjs', '.css', '.json', '.md', '.txt', '.yml', '.yaml']);
const skipDirs = new Set(['.git', 'node_modules', 'assets', 'DOOM']);
const skipFiles = new Set(['index (1).html']);
const decoder = new TextDecoder('utf-8', { fatal: true });

const badSequences = [
  ['caracter de reemplazo U+FFFD', '\uFFFD'],
  ['mojibake A-tilde', '\u00C3'],
  ['mojibake A-circunflejo', '\u00C2'],
  ['mojibake e-circunflejo', '\u00E2\u0080'],
  ['mojibake eth', '\u00F0\u0178']
];

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (entry.isFile() && !skipFiles.has(entry.name)) {
      if (allowedExt.has(path.extname(entry.name).toLowerCase())) {
        files.push(path.join(dir, entry.name));
      }
    }
  }
}
walk(root);

function position(text, index) {
  const before = text.slice(0, index);
  const line = before.split('\n').length;
  const lastNl = before.lastIndexOf('\n');
  const col = index - lastNl;
  const started = Math.max(0, index - 45);
  const ended = Math.min(text.length, index + 75);
  let snippet = text.slice(started, ended).replace(/[\r\n\t]+/g, ' ');
  if (started > 0) snippet = '...' + snippet;
  if (ended < text.length) snippet = snippet + '...';
  return line + ':' + col + ' "' + snippet + '"';
}

const problems = [];
for (const file of files) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const buf = fs.readFileSync(file);
  if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
    problems.push(rel + ': tiene BOM UTF-8 (guardar como UTF-8 sin BOM)');
  }
  let text;
  try {
    text = decoder.decode(buf);
  } catch (err) {
    problems.push(rel + ': no es UTF-8 valido');
    continue;
  }
  for (const [label, needle] of badSequences) {
    let from = 0;
    let hits = 0;
    while (true) {
      const index = text.indexOf(needle, from);
      if (index === -1) break;
      hits++;
      if (hits <= 3) {
        problems.push(rel + ':' + position(text, index) + ': ' + label);
      }
      from = index + needle.length;
    }
    if (hits > 3) {
      problems.push(rel + ': ' + (hits - 3) + ' ocurrencia(s) adicionales de ' + label);
    }
  }
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      problems.push(rel + ':' + position(text, i) + ': caracter de control U+' + code.toString(16).toUpperCase().padStart(4, '0'));
      break;
    }
  }
  if (rel === 'index.html' && !/<meta\s+charset=["']?utf-8/i.test(text)) {
    problems.push(rel + ': falta <meta charset="UTF-8">');
  }
}

if (problems.length) {
  console.error('Se encontraron ' + problems.length + ' problema(s) de codificacion:');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('OK: ' + files.length + ' archivos de texto en UTF-8 limpio.');
