// Smoke tests for the simulation core embedded in index.html.
// Run with: node tests/test-sim.js
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(new URL('../index.html', `file://${__filename}`), 'utf8');
const match = html.match(/\/\*SIM_START\*\/([\s\S]*?)\/\*SIM_END\*\//);
if (!match) throw new Error('Simulation markers were not found in index.html');
const context = { console };
vm.createContext(context);
vm.runInContext(`function clamp(x,a,b){return x<a?a:(x>b?b:x);}\n${match[1]}\nthis.api={newState,stepSim,CFG,TRACK_LEN,TRAIN_L};`, context);
const { newState, stepSim, TRACK_LEN } = context.api;
function assert(ok, message) { if (!ok) throw new Error(message); }

// Basic acceleration and braking.
const s = newState();
for (let i = 0; i < 240; i++) stepSim(s, { thr: 1, brk: 0 }, 1 / 60);
assert(s.v > 1, 'Train should accelerate when throttle is applied');
for (let i = 0; i < 600; i++) stepSim(s, { thr: 0, brk: 1 }, 1 / 60);
assert(s.v < 0.01, 'Train should stop after sustained service braking');

// Emergency braking should not produce negative speed.
const emergency = newState();
emergency.v = 10;
emergency.emg = true;
for (let i = 0; i < 600; i++) stepSim(emergency, { thr: 0, brk: 0 }, 1 / 60);
assert(emergency.v >= 0 && emergency.v < 0.01, 'Emergency braking should safely stop the train');

// The train must remain within track buffers at either end.
const boundary = newState();
boundary.p = TRACK_LEN - 30;
boundary.v = 20;
for (let i = 0; i < 120; i++) stepSim(boundary, { thr: 1, brk: 0 }, 1 / 60);
assert(boundary.p <= TRACK_LEN - 4, 'Train must not pass the end-of-track buffer');
assert(boundary.v >= 0, 'Speed must never become negative');

console.log('PASS: acceleration, service braking, emergency braking, and track boundary checks.');
