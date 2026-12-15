import assert from 'node:assert/strict';

// A failed comparison copies and prints both values. From a page element that reaches
// the whole page and the window behind it, which took 13 GB of memory and stopped the
// computer's other programs. Compare elements here and fail with their own HTML.
const element = value => typeof value?.nodeType === 'number';
const show = value => element(value) ? (value.outerHTML ?? value.nodeName).slice(0, 200) : String(value);
const { equal } = assert;
assert.equal = assert.strictEqual = (actual, expected, message) => {
  if (!element(actual) && !element(expected)) return equal(actual, expected, message);
  if (actual !== expected) assert.fail(`${message ?? 'Expected the same element'}: ${show(actual)} is not ${show(expected)}`);
};
