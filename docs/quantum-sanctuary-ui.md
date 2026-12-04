# Quantum Sanctuary UI

Route: `/sanctuary`. This is a browser-only interactive demonstration, not a deployed testnet wallet. It creates no signing key, connects no wallet, calls no RPC and accepts no real funds. Its identifiers start with `QS-DEMO-` and are not deposit addresses.

The page provides a guided creation and backup flow, a balance dashboard, simulated deposits and withdrawals with review, activity, reset and restoration. Demo state is stored under `rl80:sanctuary:demo:v1` in localStorage. Backup JSON is validated and whitelisted; it contains only simulated state. A backup restores a snapshot, not authoritative blockchain balances. Only whole demo-token amounts are accepted. Deposits and withdrawals conserve the initial 10,000 simulated tokens between wallet and vault. This is deliberately not the final real-token decimal-handling implementation.

The existing local blackletter and monospaced fonts carry the RL80 identity into the mint-and-charcoal design. The vault illustration is CSS/SVG, with no new external image dependency. Native modal dialogs provide focus containment and Escape dismissal; forms label inputs and report errors. The layout supports mobile and reduced motion.

## Run

```sh
npm ci
npm run dev -- --hostname 0.0.0.0 --port 3000
# Browse /sanctuary
node scripts/sanctuary.test.mjs
node scripts/sanctuary-browser-check.mjs
```

The browser check uses installed Chromium at `/usr/bin/chromium` if available, otherwise Playwright's browser. Set `CHROMIUM_PATH` to another binary or `SANCTUARY_URL` to another running preview. It writes screenshots and disposable demo files to a temporary directory. It exercises creation, backup, deposit, invalid amounts, withdrawal, invalid recipients, reload, reset, malformed backup rejection, restoration, Escape, mobile overflow, and uncaught browser errors.

No application secrets are required for this route. `RouteProviders` uses the original provider stack on every other route. `/sanctuary` bypasses Clerk middleware because it uses no account or authenticated functionality. The route-specific CSS restores scrolling without changing the styles of existing scenes. No navigation entry has been added to the live site's hub.

## Before connecting contracts

- Replace simulated state with reads from a pinned Base Sepolia mock-token deployment.
- Implement a reviewed browser-side leanSPHINCS signer; no server-side custody.
- Design encrypted backup and cross-device recovery with a reviewed library. Demo backup files must never be accepted as real signing-key backups.
- Add explicit chain/account verification, ERC-20 approvals, exact 18-decimal arithmetic, real transaction status and fee handling.
- Bind signed intent to the chain, vault, token, recipient, amount, nonce and expiry; display those fields before signing.
- Verify all scope and assurance language against the actual deployment, then complete the independent security review and real-token compatibility work described in the research prototype.

The UI does not claim that Base, Ethereum or RL80 is post-quantum secure. Nothing in this branch deploys a vault or modifies the RL80 contract.

## Validation in this cloud workspace

- `node scripts/sanctuary.test.mjs`: passed.
- `node scripts/sanctuary-browser-check.mjs`: passed on Chromium at 1440px desktop and 390px mobile; a separate 320px visual/scroll check also passed. No uncaught browser errors were observed.
- `/sanctuary` returns HTTP 200 and works without app credentials. Screenshots were visually inspected, including mobile dialogs and full-page scrolling.
- `npm run build` (Next 16.1.1 / Turbopack): production compilation and TypeScript checking passed. Full build completion is blocked during prerendering of `/_not-found` by the missing Clerk publishable key; existing Firebase server modules also report missing configuration. These service settings were not supplied to this workspace.
- Optional `npm run build -- --webpack`: fails on existing Coinbase package export resolution and the existing configuration's reference to an absent `patches/BufferGeometryUtils.js`. The default Turbopack compilation succeeds; no production dependency/configuration changes were made to address these unrelated webpack issues.

GitHub read access was available, but pushing the feature branch failed because no usable GitHub credentials were configured. The implementation is committed in the cloud checkout and available as a Git patch; nothing was deployed to rl80.com.
