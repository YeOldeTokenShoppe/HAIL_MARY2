# Quantum Sanctuary — project checklist and assistant handoff

**Status:** Research prototype and simulated UI completed in the original cloud workspace. Local integration and testnet deployment still need verification.

**Next milestone:** Reproduce the prototype locally, add Foundry tooling, then demonstrate a mined mock-token deposit and post-quantum-authorized withdrawal on Base Sepolia using scripts. Connect the UI after that flow works.

Save this document in `Sanctuary/docs/PROJECT-CHECKLIST.md` in your local project. Paths below are suggested organization, not a claim about files already on your computer. Checkboxes marked complete describe the earlier cloud work; the next assistant must reproduce the relevant checks locally.

## 1. Product and boundaries

Quantum Sanctuary is an optional personal RL80 vault, presented through the RL80 website. Users should be able to create a vault, back up and restore their signing key, deposit tokens, view balances, and authorize withdrawals.

The intended protection is **post-quantum withdrawal authorization**. Digital signatures are not encryption: balances and transfers remain public. This does not make RL80, Base or Ethereum post-quantum secure.

Current authorized development scope:

- Mock tokens and disposable test keys only.
- Local development and Base Sepolia; no mainnet transactions or real funds.
- No changes to the deployed RL80 token.
- No swaps, staking, arbitrary contract execution, administrator spending bypass, or conventional-key recovery bypass.
- No production-site deployment as part of this checklist.
- Use published cryptographic implementations. Do not invent a signature scheme, primitive, or incompatible browser port.
- Never put private keys or seed phrases in source control, logs, analytics, screenshots, prompts, process arguments, or application server storage.
- Do not describe the implementation as audited, production-ready, quantum-proof or AI-proof.

## 2. What already exists

### Research prototype

- [x] Published layered leanSPHINCS signer/verifier selected and pinned.
- [x] Local `MockRL80` ERC-20 and immutable vault implemented.
- [x] Local creation, deposit, signing, verification and relayed withdrawal demonstrated.
- [x] Disposable key backup, deletion of original, restoration and another withdrawal demonstrated.
- [x] 22 integration checks and 51 Python reference-vector checks passed in the recorded cloud run.
- [x] Published vector fixture compared with a separately fetched pinned EthLib checkout.
- [x] Signature size, local signing time and local gas measurements recorded.
- [x] Read-only Base Sepolia verifier execution checked with temporary bytecode overrides.
- [ ] Deploy contracts and submit actual Base Sepolia transactions.
- [ ] Independently review the complete implementation.

Prototype archive: `quantum-sanctuary-prototype.tar.gz`. Original prototype commit: `587b30c` on `experiment/quantum-sanctuary`.

The existing `contracts/Sanctuary.sol` contains `MockRL80`, `Sanctuary`, and the test `GasProbe`. **Do not create a duplicate mock token without first inspecting this implementation.** Each current vault constructs its own verifier; deployment scripts must account for that behavior rather than assume a separate verifier address is passed to the constructor.

Cryptographic source: `nconsigny/SPHINCS-`, commit `61b63f1aa07c630747db080f65fc5f9e23141d2d`. Exact files, hashes and reference commits are in `vendor/manifest.json`. The selected pair is `leansphincs_layered_signer.py` and `LeanSphincs-LayeredAsm.sol`, with 7,740-byte signatures. Similarly named variants are not interchangeable.

Read `FEASIBILITY.md`, `SECURITY.md`, `reports/validation.json` and `reports/MEASUREMENTS.md` before modifying this code. Formal-model claims do not establish the correctness of this entire application. The prototype also lacks durable enforcement of the advertised per-key signing budget.

### Website UI

Repository: `https://github.com/YeOldeTokenShoppe/HAIL_MARY2`.

- [x] Responsive `/sanctuary` page implemented.
- [x] Simulated creation, backup export/import, deposit, withdrawal and activity implemented.
- [x] Desktop/mobile browser tests passed in the cloud workspace.
- [x] Clear simulation labels and non-deposit identifiers implemented.
- [ ] Confirm the UI patch is applied in the user's local checkout.
- [ ] Connect the UI to real mock-token contracts on Base Sepolia.
- [ ] Implement and validate browser-side post-quantum signing.

UI patch: `quantum-sanctuary-ui.patch`. Original UI commit: `4d7fc86` on `feat/quantum-sanctuary-ui`; applying with `git am` may produce a different commit hash.

The UI currently creates **no signing keys**, makes **no RPC calls**, and moves **no tokens**. It uses localStorage key `rl80:sanctuary:demo:v1`. Its JSON exports are simulated progress snapshots, not cryptographic key backups. They must never be accepted as real signing-key backups.

Read the existing `quantum-sanctuary-ui.md`. The cloud's default Next.js build compiled, but prerendering was blocked by missing Clerk/Firebase configuration. A separate webpack build encountered existing Coinbase export and Three.js alias issues. Recheck locally; do not assume these failures or credentials still apply. GitHub pushing was unavailable in the cloud; local authentication may differ.

### Actual RL80

User-supplied Base mainnet address: `0x30D01555d88c76500a82754A1D53cAc082A6CB75`.

Earlier read-only inspection reported 18 decimals, trading enabled and unpaused, fees and wallet limits permanently disabled, and zero owner. These are historical observations, not a new verification or proof of compatibility. See `reports/RL80-COMPATIBILITY.md` and `reports/rl80-inspection.json`.

**Do not use this mainnet address in the mock-token deployment or transaction scripts.** Actual-token transfers have not been tested.

## 3. Milestone A — establish a reproducible local project

- [ ] Read all applicable `AGENTS.md` and repository instructions.
- [ ] Inspect Git status, remotes and branches; preserve the user's existing work.
- [ ] Locate the copied research and UI documentation; verify which code files are actually present.
- [ ] If only documentation was copied, extract the complete prototype archive into a dedicated folder such as `Sanctuary/prototype/`.
- [ ] Keep the prototype's dependency files separate from the Next.js application's files.
- [ ] Work on an isolated feature branch; do not merge or deploy production.
- [ ] Install the existing pinned dependencies using lockfiles. Record actual Node/Python versions.
- [ ] Check vendored integrity and rerun the original prototype tests.
- [ ] Run the existing UI demo and its tests if the patch is present.
- [ ] Record results, failures and missing configuration in `Sanctuary/docs/STATUS.md`.

From the prototype folder, the existing commands are:

```sh
npm ci --ignore-scripts
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
python3 scripts/check-vendor.py
npm run vectors
npm test
```

These Python paths assume macOS/Linux. Adapt for Windows without changing the underlying dependency pins. Run UI checks from the Next.js root, not the prototype folder:

```sh
node scripts/sanctuary.test.mjs
# With the dev server running and Chromium available:
node scripts/sanctuary-browser-check.mjs
```

**Exit criterion:** A documented fresh local run reproduces the mock-token flow and vector checks. Copied reports alone do not satisfy this milestone.

## 4. Milestone B — add Foundry without replacing working cryptography

- [ ] Install Foundry from its official distribution and record the exact version.
- [ ] Add a configuration in the dedicated contracts/prototype workspace; do not initialize over unrelated site files.
- [ ] Initially match the recorded Solidity 0.8.33, optimizer 200 runs, via-IR and Shanghai target. Document any intentional change.
- [ ] Pin dependency revisions and configure OpenZeppelin imports without introducing a second conflicting version.
- [ ] Keep the existing Node/Python tests as independent regression evidence.
- [ ] Add deployment scripts with explicit local/testnet chain checks and separate output files per network.
- [ ] Exercise deploy, approve, deposit, sign and withdraw against Anvil.
- [ ] Use the published Python signer as the first working client; do not require a browser port to validate deployment.
- [ ] Demonstrate restoring a disposable key and withdrawing again on Anvil.

Minimum authorization/failure coverage:

- [ ] Bind authorization to chain, vault, token, recipient, amount, nonce and expiry.
- [ ] Reject altered fields, wrong keys, corrupted signatures and malformed lengths.
- [ ] Reject expired requests and replay, including a correctly signed but expired request.
- [ ] Reject reuse across different funded vaults and different local chains.
- [ ] Show that the deployer/relayer cannot withdraw with its conventional key alone.
- [ ] Confirm failed token transfers leave nonce and balances unchanged.
- [ ] Add fuzz/invariant coverage for unauthorized spending, balance accounting and nonce behavior.
- [ ] Exercise reentrancy and adverse token-return behavior with test contracts.
- [ ] Cover zero amounts, insufficient balances, expiry boundaries and concurrent requests sharing a nonce.

**Exit criterion:** Foundry/Anvil deployment and the original vector/integration suites pass. Record compiler output and deployed bytecode identities. No bypass has been introduced to make tests pass.

## 5. Milestone C — mined Base Sepolia flow

- [ ] Configure a Base Sepolia RPC endpoint and verify chain ID **84532** from the RPC.
- [ ] Use a disposable deployment account funded only with test ETH.
- [ ] Keep conventional transaction-submission credentials separate from the PQ signing seed. Never use a production wallet key.
- [ ] Scripts must refuse mainnet and unexpected chain IDs before broadcasting.
- [ ] Deploy **MockRL80**, then a test Sanctuary vault using a disposable PQ public key.
- [ ] Record chain ID, contract addresses, public key, deployment transaction hashes, source commit, toolchain versions and constructor arguments in `DEPLOYMENTS.md`.
- [ ] Verify source/bytecode where explorer infrastructure supports it.
- [ ] Approve and deposit mock RL80; verify mined receipt and on-chain balance.
- [ ] Sign locally and submit a withdrawal through a separate relayer account.
- [ ] Restore the disposable signing key and complete another mined withdrawal.
- [ ] Verify rejection of replay and an altered authorization through network simulation; record which cases were actually mined.
- [ ] Measure signature bytes, client signing latency, verifier execution where measurable, full receipt gas, and Base-specific fee components separately.
- [ ] Document RPC outages, insufficient test ETH and other blockers rather than claiming unexecuted tests passed.

**Exit criterion:** Reproducible scripts and transaction hashes demonstrate both successful withdrawals on Base Sepolia. The earlier `eth_call` verifier probe does not satisfy this milestone.

If test ETH or infrastructure is unavailable, continue useful Anvil and browser work. Do not buy, bridge or use real funds to unblock this test.

## 6. Milestone D — browser signing and key custody

This is a separate engineering and security task, not just wiring a button to a contract.

- [ ] Select a published browser-compatible signer or a reproducible WASM build of an existing implementation compatible with the exact pinned verifier.
- [ ] Record dependencies, licensing, parameters and review limitations.
- [ ] Match published vectors and cross-check signatures with the existing Python and EVM implementations.
- [ ] Generate disposable signing keys on the user's device using secure platform randomness.
- [ ] Define locked/unlocked states, refresh behavior and key loss behavior before implementing storage.
- [ ] Use a reviewed authenticated-encryption/KDF implementation for backup protection; do not invent a backup cipher.
- [ ] Test wrong passwords, corruption, unsupported versions, interrupted export/import and cross-device restoration.
- [ ] Prevent key exposure to logs, analytics, error reporting, remote services and public environment variables.
- [ ] Measure signing and key generation on supported desktop/mobile devices, including UI responsiveness.
- [ ] Design accounting for the per-key lifetime budget across copies, restores and unpublished signatures. On-chain nonces alone are insufficient.
- [ ] Document the lack of recovery if every key copy is lost. Do not introduce conventional-key or administrator recovery.

**Exit criterion:** A fresh disposable browser key can authorize an EVM-verified withdrawal and then do so after restoration on a second supported device. Clearly document remaining custody and lifetime-budget limitations; no real funds.

## 7. Milestone E — connect the Sanctuary interface

- [ ] Keep demonstration mode unmistakably separate from testnet mode and its storage/backup formats.
- [ ] Add an explicit Base Sepolia network indicator and wrong-network handling.
- [ ] Read actual mock-token balance, vault identity and nonce from the chain; never infer authoritative balances from a backup or localStorage.
- [ ] Handle token base units with bigint/exact decimal conversion, not floating-point arithmetic.
- [ ] Connect an ordinary wallet for deposit approvals and gas payment as appropriate.
- [ ] Deploy/create a personal vault with the correct public key; confirm its bytecode and immutable settings before offering deposits.
- [ ] Add approval, deposit and withdrawal review screens with actual addresses, amounts and fee estimates.
- [ ] Generate a withdrawal digest matching the contract and require the client-side PQ signature.
- [ ] Configure relaying without giving the relayer authorization authority; disclose gas-payment behavior.
- [ ] Display submitted, pending, confirmed, rejected and failed states accurately.
- [ ] Test rejected wallet prompts, retries, expired requests, duplicate submissions, stale nonces and refreshes during transactions.
- [ ] Ensure user-facing status never labels a simulation as a mined transaction or an unsigned request as authorized.
- [ ] Verify that reintroducing wallet providers does not silently enable the existing mainnet-oriented configuration on this route.
- [ ] Re-run accessibility, keyboard, desktop and mobile tests.

**Exit criterion:** A tester can create, back up, deposit, view balances, withdraw and restore through `/sanctuary` using only Base Sepolia mock assets, with matching on-chain evidence.

## 8. Later release gates — outside the current mock-only milestone

- [ ] Independently review the exact cryptographic pair and its security assumptions, including quantum and multi-key interpretation of proof claims.
- [ ] Independently review the vault, browser signer, backup/recovery, relayer and deployment process together.
- [ ] Resolve findings and repeat affected tests; retain evidence.
- [ ] Resolve key-budget enforcement and any PQ-only rotation/migration design.
- [ ] Remediate or replace vulnerable development/runtime dependencies as appropriate; the prototype's dependency report has unresolved findings.
- [ ] Independently verify actual RL80 source/bytecode and relevant state, then test compatibility on a pinned local fork without mainnet broadcasts.
- [ ] Define monitoring, exposure limits and incident handling that cannot bypass PQ authorization.
- [ ] Obtain an explicit decision about a limited real-asset pilot only after these gates are assessed.

No amount of successful demo transactions substitutes for independent security review.

## 9. Keep the project reviewable

Create or maintain these files next to this checklist:

| Document | Contents |
|---|---|
| `STATUS.md` | Current milestone, last verified commit, completed work, blockers, next action |
| `DECISIONS.md` | Decision, alternatives, rationale, date and relevant dependency pins |
| `TEST-RESULTS.md` | Exact command, environment, source commit, result and evidence path |
| `DEPLOYMENTS.md` | Chain, addresses, constructor inputs, public keys, transaction hashes and bytecode hashes; never secrets |
| `KNOWN-LIMITATIONS.md` | Remaining security, usability, compatibility and operational limitations |

For each completed task, record:

```text
Task:
Source commit:
Environment / chain:
Command or steps:
Observed result:
Evidence file or transaction hash:
Remaining limitation:
```

Mark a checkbox complete only when evidence exists. Distinguish historical cloud results, freshly reproduced local results, read-only RPC simulations, and mined testnet transactions.

## 10. Paste this into the VS Code assistant

> Continue Quantum Sanctuary using `Sanctuary/docs/PROJECT-CHECKLIST.md` as the handoff. First inspect repository instructions, Git status, the copied documentation, prototype source and existing `/sanctuary` implementation. Preserve my local changes and work on an isolated branch. Do not assume copied documentation includes the runnable prototype or that the UI patch has been applied.
>
> Start with Milestones A and B: reproduce the existing tests and add Foundry/Anvil deployment tooling without replacing the pinned cryptographic implementation. The next target is a reproducible mock-token deposit, PQ-authorized withdrawal, and restored-key withdrawal. Proceed to Base Sepolia only when disposable test credentials and test ETH are available, enforcing chain ID 84532 before broadcasts; otherwise continue useful local work and document the blocker.
>
> Use only mock tokens and disposable keys. Do not submit mainnet transactions, use real funds, modify the actual RL80 contract, deploy the production website, or introduce an administrator/conventional-key bypass. Keep signing keys on the client and out of source control, logs, prompts and server storage. Do not mistake simulated UI backups for cryptographic backups or invent a new signature scheme.
>
> Update this checklist and the project status/test/deployment records as you work. Report what changed, what was actually tested, the evidence, remaining limitations and the next concrete step. Do not describe this prototype as audited, production-ready, quantum-proof or AI-proof.
