# Feasibility and recommendation

**Continue the research prototype. Wait before any real-fund release.** The principal feasibility question is answered positively: a personal ERC-20 vault can require leanSPHINCS authorization on current EVM functionality, with a conventional account paying transaction fees. The remaining barriers are implementation assurance, key custody and recovery, browser performance, and deployment-specific validation.

## Premise and scope

The [EF PQAI overview](https://blog.ethereum.org/2026/11/23/pqai-0) advocates conservative cryptographic assumptions and stronger software verification. It does not establish that AI has broken today's account signatures. AI-assisted bug discovery and cryptanalysis are distinct from the quantum threat to elliptic-curve signatures. A vault should make a narrow claim: its withdrawal authorization uses a candidate post-quantum signature scheme. RL80, Base execution and governance, Ethereum settlement, deposits from conventional wallets, and assets after withdrawal retain their existing dependencies.

## Exact candidate

Use the **layered leanSPHINCS Keccak** pair in [nconsigny/SPHINCS-](https://github.com/nconsigny/SPHINCS-/tree/61b63f1aa07c630747db080f65fc5f9e23141d2d), commit `61b63f1aa07c630747db080f65fc5f9e23141d2d`:

- `script/leansphincs_layered_signer.py` (Python reference signer).
- `src/keccak/LeanSphincs-LayeredAsm.sol` (`LeanSphincsLayeredAsm`).
- MIT license; EthLib vectors are CC0-1.0. Preserved notices and SHA-256 hashes are in `vendor/`.

Parameters: Keccak-256, n=16 bytes; hypertree h=26, d=3, heights 10/8/8 from top to bottom; FORS k=24, a=10; WOTS+C 64 chains, w=4, target digit sum 128, 32-bit counter. Public key is 32 bytes, seed is 32 bytes, message is a 32-byte digest, signature is **7,740 bytes**. This is not standardized FIPS 205 SLH-DSA, nor interchangeable with similarly named one-layer leanSPHINCS variants.

The normative reference pinned by this pair is [EthLib aa99d5f](https://github.com/ethereum/EthLib/tree/aa99d5fcfd84e51e337383c477c48f4fba290e00/EthLib/Cryptography/Sphincs), following sphincs.art commit `1538d0a97845c3b771088f09561ddf7607b560a1`. A separate model claims a 127-bit SUF-CMA bound in the random-oracle model up to 1,182,000,000 signing queries. Use the conservative advertised cap of **2^30 signatures per key**, across all copies and deployments. Do not treat this as a measured quantum work factor or a proof about our deployed bytecode. Expert review must establish the appropriate quantum security interpretation and multi-key assumptions.

The construction depends on hash/PRF assumptions, correct domain separation, secret seed entropy and secrecy, correct implementations and enforcement of the lifetime budget. No seed reuse across scheme variants. The prototype has no durable global signing counter: on-chain nonces prevent replay but do not count off-chain signatures. That is a release blocker.

## EVM and Base

The verifier uses ordinary Keccak and EVM operations. This prototype compiles for Shanghai and does not use a new precompile, EIP-8141 frames, ERC-4337, EIP-7702, or EIP-8288 aggregation. [EIP-8141](https://eips.ethereum.org/EIPS/eip-8141) and [EIP-8288](https://eips.ethereum.org/EIPS/eip-8288) are draft proposals. [Daisugi](https://research.projecteleven.com/articles/contributing-to-daisugi-post-quantum-devnet) explores their protocol integration; that is separate from this application vault.

Local end-to-end tests pass under Shanghai rules. `reports/base-preflight.json` records valid/invalid vector execution on Base Sepolia at a pinned block through a temporary code override. This establishes that this compiled verifier can execute there, without requiring an actual deployment. No funded testnet account was configured, so deployment, full Base withdrawals, Base gas accounting and L1 data fees remain untested.

## Costs

See `reports/local-results.json` for the exact latest run, compiler settings, host and all timings. `reports/MEASUREMENTS.md` gives the readable table. The verifier measurement is a cold external call through a probe and includes ABI/call overhead. Separate standalone verifier and full withdrawal receipts include transaction intrinsic/calldata gas. These are **local Shanghai EVM measurements**, not Base transaction prices. First-use storage writes make the first withdrawal more expensive than the second. Random keys, signature byte contents and WOTS chain distributions cause small run-to-run differences.

## Review evidence and alternative

At the pinned EthLib revision, proofs cover functional correctness, verification structure, domain separation, serialization, and known answers. Its README explicitly excludes unforgeability of that implementation and correspondence with the security model. We inspected this scope and checked vectors, but did not rebuild Lean proofs. Later EthLib revisions have expanded proof claims; they do not retroactively prove this pinned Python/Yul pair.

The verifier repository reports November 2026 spec/adversarial reviews and 52 killed mutations for the layered verifier. These are upstream reports, not an audit of Sanctuary. Its Verity workbench covers C13 and SHA2 variants, **not this layered verifier**. We have not independently reproduced those review campaigns or established their authors' independence. No review covers our vault, client, backup flow or complete application.

[ML-DSA / FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) is a standardized comparison candidate. It brings lattice assumptions and different implementation costs. No compatible ML-DSA EVM pair was benchmarked here, so we make no cost ranking. Reconsider it if leanSPHINCS assurance or client usability stalls; standardization alone does not validate a Solidity verifier.

Before real funds: independent cryptographic and application review; a reviewed browser/native signer; secure backup and restore; enforceable lifetime and PQ-only rotation/migration; Base Sepolia deployment and adversarial tests; actual-token fork tests; supply-chain remediation; reproducible compiler/bytecode checks; frontend transaction intent verification; and an operational response plan without an administrator spending bypass.

## Actual RL80 follow-up

The user supplied the Base token address during this work. Read-only metadata/state and the explorer source indicate plausible compatibility: fees and wallet caps are permanently off, trading is enabled and unpaused, and owner is zero. See [RL80-COMPATIBILITY.md](reports/RL80-COMPATIBILITY.md) for the pinned observations and source limitations. Actual-token transfers are still unverified; no real assets were used.
