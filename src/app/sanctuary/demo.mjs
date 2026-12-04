// UI simulation only. No cryptographic keys, RPC calls or signing take place here.
export const STORAGE_KEY = "rl80:sanctuary:demo:v1";
export const TOTAL = 10000;
export function validateDemo(value) {
  if (
    !value ||
    value.kind !== "rl80-sanctuary-ui-demo" ||
    value.version !== 1 ||
    typeof value.id !== "string" ||
    !/^QS-DEMO-[a-f0-9-]{36}$/.test(value.id) ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    value.name.length > 32 ||
    !Number.isSafeInteger(value.balance) ||
    !Number.isSafeInteger(value.available) ||
    value.balance < 0 ||
    value.available < 0 ||
    value.balance + value.available !== TOTAL ||
    !Array.isArray(value.activity) ||
    value.activity.length > 50 ||
    !value.activity.every(
      (a) =>
        a &&
        ["Deposit", "Withdrawal"].includes(a.type) &&
        Number.isSafeInteger(a.amount) &&
        a.amount > 0 &&
        a.amount <= TOTAL &&
        typeof a.date === "string" &&
        Number.isFinite(Date.parse(a.date)),
    )
  ) {
    throw new Error(
      "This is not a valid Sanctuary demo backup. Choose a .json file exported by this demo.",
    );
  }
  // Whitelist fields; a backup is untrusted input, never application configuration.
  return {
    kind: value.kind,
    version: 1,
    id: value.id,
    name: value.name.trim(),
    balance: value.balance,
    available: value.available,
    activity: value.activity.map((a) => ({
      type: a.type,
      amount: a.amount,
      date: a.date,
    })),
  };
}
export function parseAmount(text, maximum) {
  if (!/^[1-9]\d*$/.test(text))
    throw new Error("Enter a positive whole number of demo RL80.");
  const amount = Number(text);
  if (!Number.isSafeInteger(amount) || amount > maximum)
    throw new Error("The amount exceeds your available demo balance.");
  return amount;
}
export function transfer(state, type, amount) {
  const current = validateDemo(state);
  if (!["Deposit", "Withdrawal"].includes(type))
    throw new Error("Unknown demo action.");
  parseAmount(
    String(amount),
    type === "Deposit" ? current.available : current.balance,
  );
  const direction = type === "Deposit" ? 1 : -1;
  return {
    ...current,
    balance: current.balance + direction * amount,
    available: current.available - direction * amount,
    activity: [
      { type, amount, date: new Date().toISOString() },
      ...current.activity,
    ].slice(0, 50),
  };
}
