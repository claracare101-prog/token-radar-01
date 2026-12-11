# Token Radar

[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/claracare101-prog/token-radar-01/rank.svg)](https://make.fun/c/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/claracare101-prog/token-radar-01/reward.svg)](https://make.fun/c/token-radar-01)

The best token launch radar: every protocol DefiLlama tracks that **records no token
yet**, ranked by what its launch would be worth — priced off the tokens that already
trade — with the steps to farm each one.

## How it works

`main.ts` (Node 22, standard library only) reads the sealed snapshot at
`/input/snapshot.json`, scores every rankable pre-token protocol, and writes:

- `board.json` — 198 ranked rows (the 40 on the snapshot's watchlist plus 158 early
  finds below the floor), each with an implied value and a six-step farm plan
- `data.js` — the dashboard's dataset, beside the page
- `dashboard/` — a static page (no network): the board, a detail view for every
  protocol, a pre-token / live-token toggle, search, category and chain filters,
  sorting, the live-token comparables and the method
- `screenshots/` — the board, a protocol's detail view and a filtered view
- `dossier.json` — built with the kit's `vendor/makefun-board.ts`

## The value model (radar-2)

```
implied value = TVL × category multiple × growth multiplier × maturity multiplier
```

- **Category multiple** — the median market-cap-to-TVL of the live-token protocols
  in the same category (at least 3 of them), clamped to 0.02–1.5. A category with
  too few live names uses the overall median. No protocol name is ever special-cased.
- **Growth multiplier** — 1 + (7-day TVL change, clamped to −60%..+120%) ÷ 100 × 0.5.
- **Maturity multiplier** — 0.6 + min(age in days, 1095) ÷ 1095 × 0.4. Unknown
  listing date counts as 365 days.

A protocol is rankable when it records no token and is not a wrapped, staked or
bridged product of a token that already trades — the same rule the snapshot's
watchlist uses, applied to every row. Implied values are this radar's own claim,
never a promise that a token will be issued.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

## License

MIT. See [LICENSE](LICENSE).
