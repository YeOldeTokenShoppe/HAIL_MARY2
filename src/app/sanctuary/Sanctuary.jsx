"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  STORAGE_KEY,
  TOTAL,
  validateDemo,
  parseAmount,
  transfer,
} from "./demo.mjs";
import s from "./sanctuary.module.css";

function Icon({ name = "shield", size = 20 }) {
  const paths = {
    shield: (
      <>
        <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
      </>
    ),
    key: (
      <>
        <circle cx="8" cy="8" r="4" />
        <path d="m11 11 9 9m-5-5 3-3m-1 5 3-3" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    file: (
      <>
        <path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    restore: (
      <>
        <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
const number = (n) => n.toLocaleString("en-US");

function VaultArt() {
  return (
    <div className={s.art} aria-hidden="true">
      <div className={s.orbit} />
      <div className={s.orbitTwo} />
      <span className={s.starOne}>✦</span>
      <span className={s.starTwo}>✧</span>
      <div className={s.arch}>
        <div className={s.archInner}>
          <div className={s.rays} />
          <div className={s.seal}>
            <Icon name="lock" size={40} />
          </div>
          <span className={s.archWord}>RL80</span>
          <span className={s.archCaption}>QUANTUM SANCTUARY</span>
          <div className={s.steps} />
        </div>
      </div>
      <span className={s.artLabel}>A NEW WAY TO HOLD</span>
    </div>
  );
}

export default function Sanctuary() {
  const [vault, setVault] = useState(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState(null);
  const [name, setName] = useState("My Sanctuary");
  const [draft, setDraft] = useState(null);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");
  const [imported, setImported] = useState(null);
  const [success, setSuccess] = useState("");
  const dialog = useRef(null);
  const fileRead = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setVault(validateDemo(JSON.parse(saved)));
    } catch {
      setNotice(
        "Saved demo could not be loaded. You can restore a demo backup or start again.",
      );
    }
    setReady(true);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (mode && !element.open) element.showModal();
    if (!mode && element.open) element.close();
  }, [mode]);

  function open(next) {
    fileRead.current++;
    setError("");
    setAmount("");
    setRecipient("");
    setConfirmed(false);
    setDownloaded(false);
    setImported(null);
    setRequest(null);
    setMode(next);
  }
  function close() {
    fileRead.current++;
    setMode(null);
    setError("");
  }
  function save(next) {
    setNotice("");
    setVault(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setNotice(
        "Browser storage is unavailable. Export a demo backup before leaving this page.",
      );
    }
  }
  function download(value) {
    try {
      const blob = new Blob([JSON.stringify(validateDemo(value), null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sanctuary-demo-backup.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloaded(true);
    } catch {
      setError("The demo backup could not be exported. Please try again.");
    }
  }
  function create(event) {
    event.preventDefault();
    if (!name.trim()) return setError("Give your demo vault a name.");
    const next = {
      kind: "rl80-sanctuary-ui-demo",
      version: 1,
      id: `QS-DEMO-${crypto.randomUUID()}`,
      name: name.trim(),
      balance: 0,
      available: TOTAL,
      activity: [],
    };
    setDraft(next);
    setMode("create-backup");
    setError("");
  }
  async function readBackup(event) {
    const file = event.target.files?.[0];
    const readId = ++fileRead.current;
    setImported(null);
    setError("");
    if (!file) return;
    if (file.size > 100000)
      return setError("Choose a Sanctuary demo backup smaller than 100 KB.");
    try {
      const result = validateDemo(JSON.parse(await file.text()));
      if (readId === fileRead.current) setImported(result);
    } catch {
      if (readId === fileRead.current)
        setError(
          "Invalid demo backup. Only upload the .json file exported by this demo, never a real wallet key.",
        );
    }
  }
  function review(event) {
    event.preventDefault();
    setError("");
    try {
      const value = parseAmount(
        amount,
        mode === "deposit" ? vault.available : vault.balance,
      );
      if (
        mode === "withdraw" &&
        (!/^0x[0-9a-fA-F]{40}$/.test(recipient) || /^0x0{40}$/i.test(recipient))
      )
        throw new Error(
          "Enter a nonzero, 42-character Ethereum address for the simulation.",
        );
      setRequest({
        type: mode === "deposit" ? "Deposit" : "Withdrawal",
        amount: value,
        recipient,
      });
      setMode("review");
    } catch (e) {
      setError(e.message);
    }
  }
  function complete() {
    try {
      save(transfer(vault, request.type, request.amount));
      setSuccess(
        `${number(request.amount)} demo RL80 ${request.type === "Deposit" ? "deposited into your Sanctuary" : "withdrawn from your Sanctuary"}.`,
      );
      setMode("success");
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  const titles = {
    create: "Your Sanctuary starts here.",
    "create-backup": "Practice your backup.",
    backup: "Save your demo progress.",
    restore: "Welcome back.",
    deposit: "Make room for your RL80.",
    withdraw: "Your tokens. Your decision.",
    review: "Take a moment to review.",
    success: "All set.",
    reset: "Start a fresh demonstration?",
  };

  return (
    <div className={s.page}>
      <a className={s.skip} href="#vault">
        Skip to your vault
      </a>
      <header className={s.header}>
        <Link href="/hub" className={s.brand} aria-label="RL80 home">
          RL80<span>OUR LADY OF PERPETUAL PROFIT</span>
        </Link>
        <nav aria-label="Sanctuary navigation">
          <a className={s.active} href="#vault">
            Sanctuary
          </a>
          <a href="#understand">How it works</a>
        </nav>
        <span className={s.demoBadge}>
          <Icon name="spark" size={15} /> Interactive demo
        </span>
      </header>
      <main className={s.main}>
        <section className={s.hero} aria-labelledby="sanctuary-title">
          <div className={s.heroCopy}>
            <div className={s.eyebrow}>
              <span /> AN RL80 EXPERIMENT IN WHAT COMES NEXT
            </div>
            <h1 id="sanctuary-title">
              Quantum
              <br />
              <span>Sanctuary</span>
              <sup>✦</sup>
            </h1>
            <p>
              A familiar place for your tokens.
              <br />A new frontier for their protection.
            </p>
            <div className={s.heroFoot}>
              <Icon name="shield" />
              <span>Exploring post-quantum withdrawal authorization</span>
            </div>
          </div>
          <VaultArt />
        </section>
        <div className={s.demoNote}>
          <span className={s.noteTag}>DEMO MODE</span>
          <p>
            Explore with simulated RL80. No real funds, wallet connection, or
            blockchain transactions.
          </p>
          <span className={s.network}>Designed for Base</span>
        </div>
        {notice && (
          <p className={s.notice} role="status">
            {notice}
          </p>
        )}
        <div className={s.workspace} id="vault">
          <section className={s.vaultCard} aria-labelledby="vault-title">
            <div className={s.cardTop}>
              <div>
                <span className={s.eyebrow}>YOUR PERSONAL VAULT</span>
                <h2 id="vault-title">
                  {vault?.name || "A place of your own."}
                </h2>
              </div>
              <span className={s.status}>
                {vault ? "Demo vault active" : "Not created yet"}
              </span>
            </div>
            <div className={s.balance}>
              <span>Vault balance</span>
              <div>
                {number(vault?.balance || 0)}
                <span>RL80</span>
              </div>
              <small>Simulated tokens · No monetary value</small>
            </div>
            {vault ? (
              <>
                <div className={s.actions}>
                  <button className={s.primary} onClick={() => open("deposit")}>
                    <Icon name="plus" /> Deposit
                  </button>
                  <button
                    className={s.secondary}
                    onClick={() => open("withdraw")}
                    disabled={!vault.balance}
                  >
                    <Icon name="minus" /> Withdraw
                  </button>
                </div>
                <div className={s.vaultMeta}>
                  <span>Demo wallet available</span>
                  <strong>{number(vault.available)} RL80</strong>
                </div>
                <div className={s.vaultId}>
                  <span>Demo ID · not a deposit address</span>
                  <code>{vault.id}</code>
                </div>
                <div className={s.smallActions}>
                  <button onClick={() => open("backup")}>
                    <Icon name="file" size={16} /> Export demo backup
                  </button>
                  <button onClick={() => open("reset")}>Reset demo</button>
                </div>
              </>
            ) : (
              <>
                <div className={s.actions}>
                  <button
                    className={s.primary}
                    disabled={!ready}
                    onClick={() => open("create")}
                  >
                    <Icon name="plus" />{" "}
                    {ready ? "Create demo vault" : "Loading demo…"}
                  </button>
                  <button
                    className={s.secondary}
                    disabled={!ready}
                    onClick={() => open("restore")}
                  >
                    <Icon name="restore" /> Restore demo
                  </button>
                </div>
                <div className={s.startHint}>
                  <Icon name="key" size={17} />
                  <span>
                    Start with 10,000 demo RL80. Explore at your own pace.
                  </span>
                </div>
              </>
            )}
          </section>
          <aside className={s.custodyCard}>
            <div className={s.keyEmblem}>
              <Icon name="key" size={30} />
            </div>
            <span className={s.eyebrow}>A DIFFERENT KIND OF AUTHORIZATION</span>
            <h2>
              Your key.
              <br />
              Your sanctuary.
            </h2>
            <p>
              The proposed vault uses a post-quantum signature to authorize each
              withdrawal. The key stays with you.
            </p>
            <div className={s.fact}>
              <Icon name="check" size={16} />
              <span>No administrator spending access</span>
            </div>
            <div className={s.fact}>
              <Icon name="check" size={16} />
              <span>Designed around user-held keys</span>
            </div>
            <a href="#understand">
              Understand the protection <span>+</span>
            </a>
          </aside>
        </div>
        <section className={s.activity} aria-labelledby="activity-title">
          <div className={s.sectionHeading}>
            <h2 id="activity-title">Vault activity</h2>
            <span>THIS DEMONSTRATION ONLY</span>
          </div>
          {vault?.activity.length ? (
            <ul>
              {vault.activity.map((item, i) => (
                <li key={`${item.date}-${i}`}>
                  <div className={s.activityIcon}>
                    <Icon name={item.type === "Deposit" ? "plus" : "minus"} />
                  </div>
                  <div>
                    <strong>{item.type}</strong>
                    <span>
                      {new Date(item.date).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · Simulated
                    </span>
                  </div>
                  <strong className={item.type === "Deposit" ? s.positive : ""}>
                    {item.type === "Deposit" ? "+" : "−"}
                    {number(item.amount)} <small>RL80</small>
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <div className={s.empty}>
              <Icon name="file" size={25} />
              <div>
                <strong>Your story starts with a deposit.</strong>
                <p>Create a demo vault to see your activity here.</p>
              </div>
            </div>
          )}
        </section>
        <section id="understand" className={s.understand}>
          <div className={s.sectionHeading}>
            <h2>New cryptography. Clear boundaries.</h2>
            <span>KNOW WHAT YOU HOLD</span>
          </div>
          <div className={s.explainGrid}>
            <article>
              <Icon name="shield" />
              <h3>Authorization, not secrecy.</h3>
              <p>
                Post-quantum signatures are designed to resist quantum attacks.
                They authorize spending; balances and transfers remain public.
              </p>
            </article>
            <article>
              <Icon name="key" />
              <h3>Your backup matters.</h3>
              <p>
                In a real vault, losing every copy of your signing key would
                lock your tokens. Recovery must preserve the same protection.
              </p>
            </article>
            <article>
              <Icon name="spark" />
              <h3>A first step, not a promise.</h3>
              <p>
                This UI does not generate keys or verify signatures. The
                research prototype protects withdrawal authorization, not all of
                Base or Ethereum.
              </p>
            </article>
          </div>
          <details className={s.details}>
            <summary>What is working today, and what comes next?</summary>
            <p>
              The separate local research prototype has demonstrated mock-token
              deposits, leanSPHINCS-authorized withdrawals, and restored-key
              signing. This page simulates that experience without connecting to
              those contracts. Browser signing, encrypted key backups, full Base
              Sepolia deployment, and independent security review are still
              required before a real-asset release.
            </p>
            <p>
              Demo exports contain only your simulated vault progress. They are
              not signing keys and cannot recover a real wallet. Restoring an
              export rolls the simulation back to its saved state; actual
              on-chain balances would never be restored from a backup file.
            </p>
          </details>
        </section>
      </main>
      <footer className={s.footer}>
        <Link href="/hub" className={s.footerLogo}>
          RL80
        </Link>
        <span>A little faith in the future. A lot of care in the details.</span>
        <span>Quantum Sanctuary · Research preview</span>
      </footer>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-labelledby="dialog-title"
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className={s.dialogBody}>
          <button className={s.close} aria-label="Close dialog" onClick={close}>
            <Icon name="close" />
          </button>
          <span className={s.eyebrow}>QUANTUM SANCTUARY · DEMO</span>
          <h2 id="dialog-title">{titles[mode]}</h2>
          {mode === "create" && (
            <form onSubmit={create}>
              <p>
                Practice creating your own vault. No real signing key or
                on-chain account is created.
              </p>
              <label htmlFor="vault-name">Vault name</label>
              <input
                id="vault-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                required
                autoComplete="off"
              />
              <div className={s.dialogNote}>
                <Icon name="key" />
                <span>
                  Next, you’ll save a demo backup and learn how recovery works.
                </span>
              </div>
              <button className={s.primary} type="submit">
                Continue to backup
              </button>
            </form>
          )}
          {(mode === "create-backup" || mode === "backup") && (
            <>
              <p>
                Export your simulated vault progress. This file contains no
                private key and holds no real tokens.
              </p>
              <div className={s.backupBox}>
                <Icon name="file" size={32} />
                <strong>sanctuary-demo-backup.json</strong>
                <span>Demo progress only · JSON file</span>
                <button
                  className={s.secondary}
                  onClick={() =>
                    download(mode === "create-backup" ? draft : vault)
                  }
                >
                  {downloaded ? "Download again" : "Download demo backup"}
                </button>
              </div>
              {mode === "create-backup" ? (
                <>
                  <label className={s.checkbox}>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />{" "}
                    <span>
                      I saved the demo file. I understand a real wallet would
                      need a secure signing-key backup.
                    </span>
                  </label>
                  <button
                    className={s.primary}
                    disabled={!downloaded || !confirmed}
                    onClick={() => {
                      save(draft);
                      setSuccess(
                        "Your demo vault is ready. You have 10,000 simulated RL80 to explore with.",
                      );
                      setMode("success");
                    }}
                  >
                    Create my demo vault
                  </button>
                </>
              ) : (
                <button className={s.primary} onClick={close}>
                  Done
                </button>
              )}
            </>
          )}
          {mode === "restore" && (
            <>
              <p>
                Choose a backup exported by this demonstration. Never upload a
                real private key or seed phrase.
              </p>
              <label className={s.upload} htmlFor="backup-file">
                <Icon name="restore" size={28} />
                <span>Select a demo backup</span>
                <small>JSON · up to 100 KB</small>
              </label>
              <input
                className={s.fileInput}
                id="backup-file"
                type="file"
                accept=".json,application/json"
                onChange={readBackup}
              />
              {imported && (
                <div className={s.dialogNote}>
                  <Icon name="check" />
                  <span>
                    {imported.name} · {number(imported.balance)} demo RL80
                    <br />
                    Valid demo snapshot. No blockchain account will be restored.
                  </span>
                </div>
              )}
              <button
                className={s.primary}
                disabled={!imported}
                onClick={() => {
                  save(imported);
                  setSuccess("Your saved demo progress has been restored.");
                  setMode("success");
                }}
              >
                Restore demo progress
              </button>
            </>
          )}
          {(mode === "deposit" || mode === "withdraw") && (
            <form onSubmit={review}>
              <p>
                {mode === "deposit"
                  ? "Move simulated RL80 from your demo wallet into your vault."
                  : "Practice reviewing a withdrawal. This demo does not sign or send a transaction."}
              </p>
              <div className={s.available}>
                Available{" "}
                <strong>
                  {number(mode === "deposit" ? vault.available : vault.balance)}{" "}
                  demo RL80
                </strong>
              </div>
              <label htmlFor="amount">Amount (whole demo RL80)</label>
              <div className={s.amountInput}>
                <input
                  id="amount"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setAmount(
                      String(
                        mode === "deposit" ? vault.available : vault.balance,
                      ),
                    )
                  }
                >
                  Max
                </button>
              </div>
              {mode === "withdraw" && (
                <>
                  <label htmlFor="recipient">
                    Recipient address (simulation only)
                  </label>
                  <input
                    id="recipient"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="0x…"
                    autoComplete="off"
                    spellCheck="false"
                    required
                  />
                  <button
                    className={s.textButton}
                    type="button"
                    onClick={() =>
                      setRecipient("0x1111111111111111111111111111111111111111")
                    }
                  >
                    Use example recipient
                  </button>
                </>
              )}
              <button className={s.primary} type="submit">
                Review {mode === "deposit" ? "deposit" : "withdrawal"}
              </button>
            </form>
          )}
          {mode === "review" && request && (
            <>
              <p>Check the details before updating your demonstration.</p>
              <dl className={s.review}>
                <div>
                  <dt>Action</dt>
                  <dd>{request.type}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>{number(request.amount)} demo RL80</dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd>Simulation · no chain connected</dd>
                </div>
                {request.type === "Withdrawal" && (
                  <div>
                    <dt>Recipient</dt>
                    <dd className={s.address}>{request.recipient}</dd>
                  </div>
                )}
                <div>
                  <dt>Network fee</dt>
                  <dd>None in this demo</dd>
                </div>
              </dl>
              <div className={s.dialogNote}>
                <Icon name="shield" />
                <span>
                  {request.type === "Withdrawal"
                    ? "A real withdrawal would require your post-quantum signature. This button only updates simulated balances."
                    : "A real deposit would require token approval and a transfer from your existing wallet."}
                </span>
              </div>
              <button className={s.primary} onClick={complete}>
                Confirm simulated {request.type.toLowerCase()}
              </button>
              <button
                className={s.textButton}
                onClick={() =>
                  setMode(request.type === "Deposit" ? "deposit" : "withdraw")
                }
              >
                Edit details
              </button>
            </>
          )}
          {mode === "success" && (
            <>
              <div className={s.successMark}>
                <Icon name="check" size={32} />
              </div>
              <p role="status">{success}</p>
              <p className={s.muted}>
                No real tokens moved. No blockchain transaction was submitted.
              </p>
              <button className={s.primary} onClick={close}>
                Back to my Sanctuary
              </button>
            </>
          )}
          {mode === "reset" && (
            <>
              <p>
                This removes this browser’s simulated vault and activity. Export
                a demo backup first if you want to restore this progress.
              </p>
              <button
                className={s.primary}
                onClick={() => {
                  try {
                    localStorage.removeItem(STORAGE_KEY);
                  } catch {
                    setError(
                      "Browser storage could not be cleared. Please try again.",
                    );
                    return;
                  }
                  setVault(null);
                  close();
                  setNotice(
                    "Demo reset. You can create a new vault or restore your saved demo.",
                  );
                }}
              >
                Reset this demo
              </button>
              <button className={s.textButton} onClick={close}>
                Keep my demo
              </button>
            </>
          )}
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
