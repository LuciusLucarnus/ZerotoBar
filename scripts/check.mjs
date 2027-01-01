// Assert-based self-check for the pure logic and the plan data. Run: npm run check
// The checks live in scripts/check/logic.mjs and scripts/check/rounds.mjs so each file stays small.
import './check/logic.mjs';
import './check/rounds.mjs';

console.log('check: all assertions passed');
