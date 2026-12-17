import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { normalizeText } from './text.mjs';

const directory = new URL('./cases/', import.meta.url);
for (const name of readdirSync(directory)) {
  const { input, expected } = JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
  test(name, () => assert.equal(normalizeText(input), expected));
}
