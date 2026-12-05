# Quantum Sanctuary — feasibility prototype

**Decision: continue with a mock-only research milestone; wait before accepting real funds.** A published leanSPHINCS layered signer and Solidity verifier support the requested withdrawal flow using ordinary EVM execution. The local demonstration works, including restoration of a disposable key. See [FEASIBILITY.md](FEASIBILITY.md), [SECURITY.md](SECURITY.md), and the machine-readable [results](reports/local-results.json).

This is a standalone experiment on branch `experiment/quantum-sanctuary`. The supplied workspace contained no RL80/Next.js repository or repository instructions. No production site or token contract was changed. There is no web interface in this milestone: “client” means a local Python/Node CLI, suitable for later replacement by a reviewed browser signer.

## Reproduce

Tested with Node **24.22.3**, npm **11.19.1**, Python **3.12.14**, on Linux x64. Use a disposable development machine.

```sh
cd /workspace/quantum-sanctuary
npm ci --ignore-scripts --cache /tmp/sanctuary-npm
python3 -m venv .venv
.venv/bin/pip install --no-cache-dir -r requirements.txt
python3 scripts/check-vendor.py
npm run vectors
npm test
```

`npm test` compiles the Solidity contracts, starts two in-process local chains (31337/31338), creates a disposable signing key and vault, deposits 100 mock RL80, withdraws 10, backs up the key, deletes the original, restores it and withdraws another 7. The final vault balance is 83. It also executes authorization failure cases and writes `reports/local-results.json`. `npm run demo` runs the same demonstration. No external RPC, real token, faucet, mainnet transaction, or network listener is involved in these commands.

The local relayer is a separate Ganache EOA. It submits an ordinary transaction but cannot authorize withdrawal by itself. Deterministic Ganache accounts are public test accounts and must never receive real funds. PQ keys are fresh on every run. Known-answer fixtures contain publicly published test seeds only.

The benchmark includes key loading, top-tree reconstruction, signing and the signer's self-check; it excludes Python startup and transport. Four signatures are timed, so these are small-sample measurements, not a performance distribution. Node 24 triggers Ganache's documented µWS JavaScript fallback warning; tests still execute. The pinned development toolchain has unresolved dependency advisories; see SECURITY.md.

## Optional read-only network checks

```sh
node --use-env-proxy scripts/base-preflight.mjs
node --use-env-proxy scripts/inspect-rl80.mjs
```

The first checks a valid and invalid public vector against verifier bytecode temporarily supplied through Base Sepolia `eth_call` state overrides. It broadcasts nothing. The second reads the user-supplied RL80 address on Base mainnet. Neither command accepts private keys. In environments without a proxy, Node may also run these scripts without `--use-env-proxy`.

**No Base Sepolia vault deployment or mined withdrawal has been tested.** No funded testnet signer was configured. Do not interpret the read-only verifier probe or local gas numbers as a Base fee quote.

## Files

- `contracts/Sanctuary.sol`: immutable personal vault, mock ERC-20, gas probe.
- `client/authorization.mjs`: canonical withdrawal digest and key encoding.
- `client/key.py`: local key creation, signing, backup and restoration.
- `vendor/`: unchanged published signer, verifier and vectors; origin and checksums in `vendor/manifest.json`.
- `test/integration.mjs`: working flow, real cryptographic signatures, failure tests and gas measurement.
- `reports/`: measured results, read-only network observations and dependency-advisory output.

For an independent vector provenance check, clone `https://github.com/ethereum/EthLib.git`, fetch `pull/152/head`, and check out `aa99d5fcfd84e51e337383c477c48f4fba290e00`. Then run:

```sh
.venv/bin/python vendor/ethlib_sphincs_fixture.py /path/to/EthLib \
  -o vendor/leansphincs-layered-ethlib.json --check
```

This comparison was performed successfully. The signer passes 51 checks, including published key generation, signatures, verification and intermediate known-answer values. The EVM runs 22 verification cases; two malformed fixed-width key/message inputs are rejected at the client/ABI boundary instead of being padded into different requests.
