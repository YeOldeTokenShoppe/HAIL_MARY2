# Local measurements

Measured on 2026-12-04T10:46:06.697Z (UTC). See `local-results.json` for raw samples and host details.

| Measurement | Result |
|---|---:|
| Signature bytes | 7740 |
| Withdrawal calldata bytes | 7940 |
| Key generation (ms) | 1088.29 |
| Mean client signing (ms, n=4) | 2523.53 |
| Signing range (ms) | 2470.84–2573.14 |
| Cold verifier call with probe overhead (gas) | 86813 |
| Standalone verifier transaction (gas) | 228266 |
| First full withdrawal transaction (gas) | 290774 |
| Restored-key withdrawal transaction (gas) | 256415 |
| Vault deployment including new verifier (gas) | 1210739 |
| Verifier runtime bytecode (bytes) | 3283 |

Solidity 0.8.33, optimizer 200 runs, via-IR, Shanghai EVM, Ganache 7.9.2; Node 24.22.3 and Python 3.12.14 on Linux x64 (AMD EPYC 9V74). Signing is a local Python CLI process with PyCryptodome 3.23.0; it includes key loading, rebuilding the top tree and self-verification, but excludes interpreter startup. Four samples do not establish tail latency or browser performance.

Verifier call gas includes a cold external call and encoding overhead through GasProbe; it is not a pure instruction trace of the verifier. Transaction gas is from actual local receipts and includes intrinsic/calldata gas. Full withdrawals use a mock token, a fresh recipient and a previously unused nonce for the first withdrawal; subsequent nonzero storage slots explain much of the cost difference. The local chains have IDs 31337 and 31338, not Base chain IDs. These numbers omit Base L1 data fees and any differences in current fork gas schedules.

Base Sepolia read-only verifier execution passed (see `base-preflight.json`). No Base deployment or withdrawal transaction was sent, so Base verifier receipt gas and full withdrawal gas are **not measured**.
