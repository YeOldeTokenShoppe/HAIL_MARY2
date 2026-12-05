# RL80 read-only compatibility inspection

User-supplied address: [`0x30D01555d88c76500a82754A1D53cAc082A6CB75`](https://basescan.org/address/0x30D01555d88c76500a82754A1D53cAc082A6CB75#code), Base chain ID 8453.

**Finding: likely compatible with the narrow ERC-20 flow, but actual-token transfers remain unverified.** No real-token transfer, approval, deposit, deployment or transaction was submitted. The demonstration uses only MockRL80.

At block `0x3ee5d00`, read-only RPC calls returned:

| Property | Observation |
|---|---|
| Name / symbol | Our Lady of Perpetual Profit / RL80 |
| Decimals | 18 |
| Total supply | 80,000,000,000 RL80 |
| Owner | Zero address |
| Trading enabled / paused | true / false |
| Fees permanently disabled | true |
| Buy / sell fee BPS | 0 / 0 |
| Max wallet enabled / permanently off | false / true |

The report includes the 16,817-byte deployed code's Keccak hash and block number. These are observations of the address supplied by the user, not independent authentication of the token's identity.

BaseScan exposes `src/RL80.sol`, contract `OurLadyOfPerpetualProfit`, using OpenZeppelin ERC20 and Ownable2Step. The reviewed source snapshot is in `reference/RL80.sol`; SHA-256 `df3229ecbcd983312e4f9c004f27f5bfdd3c10e974a8de31920e7128fd388116`. We have not independently reproduced the source-to-deployed-bytecode match. The source has standard ERC20 allowance/transfer behavior with an `_update` override that can restrict paused/pre-trading transfers, levy pair-trade fees, and enforce a maximum recipient wallet balance. The observed settings disable those restrictions. The source's rescue function cannot rescue RL80 itself and operates on the token contract's holdings, not arbitrary vault balances.

Ownership is observed as renounced; under the displayed implementation this disables its owner-only configuration. The source's permanent-off flags prevent re-enabling fees or max-wallet restrictions. These facts reduce apparent compatibility concerns but do not prove contract correctness or absence of hidden behavior in the deployed code.

Before any integration: independently match bytecode/source, verify any proxy or delegation behavior, repeat state checks, and test approval/deposit/withdrawal on a pinned local fork. Test boundary amounts, actual balances received, recipient constraints and revert behavior. Retain a clear gross-versus-net amount policy if any token transfer fee can apply. No change to RL80 is proposed.
