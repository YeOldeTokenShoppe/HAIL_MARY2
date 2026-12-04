import assert from "node:assert/strict";
import {
  validateDemo,
  parseAmount,
  transfer,
  TOTAL,
} from "../src/app/sanctuary/demo.mjs";
const state = {
  kind: "rl80-sanctuary-ui-demo",
  version: 1,
  id: "QS-DEMO-12345678-1234-1234-1234-123456789abc",
  name: "Test",
  balance: 0,
  available: TOTAL,
  activity: [],
};
assert.equal(
  transfer(transfer(state, "Deposit", 500), "Withdrawal", 200).balance,
  300,
);
assert.equal(state.balance, 0);
for (const amount of [
  "0",
  "-1",
  "1.2",
  "1e3",
  "Infinity",
  "9007199254740993",
  "10001",
])
  assert.throws(() => parseAmount(amount, TOTAL));
assert.throws(() => transfer(state, "Withdrawal", 1));
assert.throws(() => validateDemo({ ...state, balance: 1 }));
assert.throws(() => validateDemo({ ...state, kind: "wallet-key" }));
assert.throws(() =>
  validateDemo({
    ...state,
    activity: [{ type: "Deposit", amount: 1, date: "bad" }],
  }),
);
assert.deepEqual(
  validateDemo({ ...state, privateKey: "not-a-real-key" }),
  state,
);
console.log("Sanctuary simulation validation passed");
