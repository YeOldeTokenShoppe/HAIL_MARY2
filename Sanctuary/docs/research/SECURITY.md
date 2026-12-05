# Threat model, limitations and review boundaries

## Authorization

The signed message is `keccak256(abi.encode(DOMAIN, chainId, vault, token, recipient, amount, nonce, expiry))`. DOMAIN is `keccak256("Quantum Sanctuary withdrawal v1")`. The contract uses its own chain ID, address and immutable token; these cannot be supplied by a relayer. Expiry is inclusive (`block.timestamp <= expiry`). Amount is in ERC-20 base units. The next nonce is committed before token transfer; a revert rolls back both nonce and balances. OpenZeppelin SafeERC20 handles ERC-20 return conventions, and ReentrancyGuard surrounds both deposit and withdrawal.

Each deployment fixes its public key and constructs a new immutable verifier. There is no owner, upgrade, delegatecall, arbitrary target, administrator recovery, ECDSA fallback, rescue, or external allowance-granting function. The ERC-20's own behavior and underlying chain remain trusted. A relayer can censor or race an authorized submission but cannot change its recipient or amount. Anyone can relay the exact authorized request. Sequential nonces mean only one of competing requests with the same nonce can succeed.

The client must derive and display the same digest fields; the prototype checks hash equivalence but offers no human confirmation UI. It does not authenticate a browser distribution or defend against a compromised client. A substituted vault public key at deployment can lose deposits. Verify deployment code, immutables and the public key before depositing in any future product.

## Keys and restoration

The Python CLI creates a 32-byte seed using OS randomness. During the demonstration it exists only in the signing client process memory and 0600 files under a newly created 0700 temporary directory. Backup and restore use the upstream `LS-LYKEY` format and refuse overwrites. Original key deletion occurs before restored-key signing. No seed is passed in process arguments, emitted in logs, committed, sent to RPC, analytics, or an application server. Public vectors deliberately include publicly known test seeds; never use them as wallet keys.

Here “local” is the development computer running the CLI (the shared Cloud workspace during this session), not the user's own laptop. There is no deployed signing service. For real user custody the signer and backup must move to the user's trusted device.

Backups are plaintext **for disposable testing only**. Files and byte buffers are not securely erased; process copies, swap, crash dumps and host administrators are outside the protection provided here. Cleanup runs in `finally` on normal failure/success but a killed process may leave its temporary directory. No key is password-encrypted, stored in a hardware device, or protected against a compromised OS. Production requires authenticated encryption through a reviewed library, a recovery UX, host/browser threat analysis and secure entropy handling.

There is no lost-key recovery or key rotation. Losing every copy locks the vault. A leaked seed permits authorization; PQ signatures do not fix theft. A restored backup can sign future nonces, but cannot reset the vault's nonce. The key's lifetime budget must include all signatures ever generated, including rejected, unpublished and cross-chain requests. Backup rollback makes a simple local counter insufficient. The prototype intentionally does not claim lifetime-budget enforcement.

## Tests and limits

Integration checks use actual signatures and transactions. Rejection checks verify the expected revert class, unchanged nonce and unchanged vault balance. Coverage includes recipient/amount/nonce/expiry tampering, token/chain/vault digest changes, a second funded vault, a second funded local chain at identical addresses, corrupt/missing/short/long signatures, replay, a valid but expired authorization, insufficient-balance rollback, and restored-key withdrawal. Published vectors additionally cover altered key material and internal signature components. This is not an exhaustive fuzz campaign or proof of absence of bugs.

The vault has been tested with a conventional mock ERC-20 only. No adversarial token/reentrancy harness or actual RL80 fork transaction has been run. No browser, mobile device, hardware wallet or testnet transaction benchmark is included.

## Dependencies

Exact JS transitive dependencies and integrity hashes: `package-lock.json`. Direct pins: OpenZeppelin Contracts 5.4.0 (MIT), ethers 6.17.0 (MIT), solc-js 0.8.33 (GPL-3.0 compiler tooling), Ganache 7.9.2 (MIT). Python: PyCryptodome 3.23.0 (BSD/public-domain components), pinned in `requirements.txt`. Cryptographic vendored files retain MIT notices; vectors retain CC0 provenance.

Ganache is a legacy development dependency with unresolved advisories, including critical transitive findings. Solc's pinned tooling also has advisories. `reports/npm-audit.json` records the registry assessment, which is not a security audit of this project and can change. Ganache runs in-process without a listening port and holds only public local-chain EOA keys. Do not ship this development dependency tree or use it to custody assets. Review and replace affected tooling before broader deployment; blindly applying a suggested major-version downgrade is not a remediation plan.

All included Solidity contracts and client glue are new prototype code. Passing vectors demonstrates tested compatibility, not a security certification. Review must cover compiler output, assembly memory behavior, malformed calldata, multi-key security assumptions, key custody, token interactions and the frontend as one system.

At the recorded registry check, npm reported 37 findings (6 critical, 23 high, 6 moderate, 2 low). This count includes nested/bundled development packages; it does not establish exploitability in the demonstrated path.
