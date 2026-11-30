// Validation tests for the local save format. Run: node tests/test-save.js
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(new URL('../index.html', `file://${__filename}`), 'utf8');
const match = html.match(/function validSave\(o\)\{[\s\S]*?\n\}/);
if (!match) throw new Error('validSave function was not found');
const context = { TRACK_LEN: 900, SAVE_VER: 2, isFinite };
vm.createContext(context);
vm.runInContext(`${match[0]}\nthis.check = validSave;`, context);
const valid = { ver: 2, money: 120, trips: 3, dist: 450, p: 300, dir: 1, target: 0, q: 1, snd: true };
function assert(ok, message) { if (!ok) throw new Error(message); }
assert(context.check(valid), 'A valid current save should be accepted');
assert(context.check({ ...valid, ver: 1 }), 'A supported legacy save should remain accepted');
assert(!context.check({ ...valid, p: 901 }), 'Out-of-track position must be rejected');
assert(!context.check({ ...valid, dir: 0 }), 'Invalid direction must be rejected');
assert(!context.check({ ...valid, target: 2 }), 'Invalid target must be rejected');
assert(!context.check({ ...valid, money: NaN }), 'Non-finite values must be rejected');
assert(!context.check(null), 'Empty save must be rejected');
console.log('PASS: current/legacy save acceptance and invalid-save rejection.');
