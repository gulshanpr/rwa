# RWABeat design

How the site looks, reads and behaves, and why. Companion to [PRD.md](./PRD.md). The tokens are in `app/globals.css`, the parts in `components/`.

## 1. The idea

RWABeat reads like a **public test report**: the kind a consumer group publishes about kettles or child seats. White page, black headings on a heavy rule, tables, a few charts, and a clear mark for every verdict.

The reader has one question: _what could go wrong with this token?_ They may not know finance, and they may not know code. So:

1. **Answer first.** A heading says what we found ("12 accounts can act alone"), not what the section is about ("Permissions").
2. **One thing at a time.** Every risk has its own page. A page starts with the rating, then the checks behind it, then the numbers, then the evidence.
3. **Detail stays, but folded.** Nothing was removed to make a page look simple. Long tails sit behind a link that says what is inside ("Show 3 more: 3 weaknesses").
4. **Color means a rating.** Green, yellow and red are used for nothing else.
5. **Unknown is a finding.** Write "Not public" and when we looked. Never leave a gap, and never show 0 for something we don't know.
6. **No total score.** Ratings are never added up, averaged or ranked into a single number.

## 2. Getting around

Four links at the top of every page, always in the same place. Everything else hangs off an asset.

| Link | Address | Answers |
| --- | --- | --- |
| Assets | `/` | Which assets have problems, and where? |
| Compare | `/screener` | How do the numbers differ? |
| Alerts | `/alerts` | What changed? |
| How we rate | `/methodology` | Why is this red? |

An asset has the same 11 sections in the same order, defined once in `lib/sections.ts`: Overview, the seven risks, Lending markets, History, Sources. They appear in three ways, all from that list:

- a list on the left from 1024px, with the rating mark next to each risk;
- a "Section" menu that stays on screen below that;
- Previous and Next at the end of every section, so an asset also reads front to back.

"Switch asset" opens the same section for another asset. Search (`/` or `⌘K`) finds assets, pages and any address we know, and opens the row that address is on.

Filters live in the address, so a filtered list can be shared and Back works. Use `setParams` for filters and `goToHash` for links within a page: the router ignores history entries it didn't make.

## 3. Look

### Color

| Token | Value | Used for |
| --- | --- | --- |
| `page` / `wash` / `wash-strong` | `#ffffff` `#f3f6f8` `#e8edf1` | Page, quiet blocks, the current item and the empty part of a bar |
| `line` / `line-strong` | `#dbe1e6` `#b4bfc8` | Between rows / under table headings and around controls |
| `fg` / `fg-muted` / `fg-subtle` | `#14202a` `#465460` `#5d6b77` | Text, second-level text, axis labels |
| `accent` | `#0f5b9e` | Links, and the first data series |
| `series-2` | `#4798d0` | The second data series. No chart has a third |
| `band` | `#0f2b40` | Top bar, the chosen option, tooltips |
| `risk-green` `risk-yellow` `risk-red` | `#0e9273` `#b57200` `#b3202c` | Ratings only, each with a pale `-wash` for cells |

All text is at least 4.5:1 on every background it is used on, and marks are at least 3:1. The site is light only, on purpose.

### Type

Atkinson Hyperlegible Next, and its Mono for addresses. It was drawn to keep similar characters apart (0 and O, 1, l and I), which matters when people compare addresses and amounts.

| Token | Size / line | Used for |
| --- | --- | --- |
| `h1` | 32 / 38 | Page title, name of the asset |
| `title` | 26 / 32 | The section you are in |
| `h2` | 21 / 28 | Heading of a part, under its rule |
| `h3` | 17 / 24 | Group inside a table |
| `body` | 16 / 25 | Findings and running text |
| `table` | 15 / 22 | Tables, facts, controls |
| `small` | 14 / 20 | Notes, labels |
| `caption` | 13 / 18 | Axis labels. Nothing is smaller than this |

Two weights: regular and bold. Lines of text stay under about 70 characters. Add `nums` to numbers that line up in a column.

### Space and shape

- The page is up to 1240px wide. A part starts with a 2px dark rule and a heading (`Section`), 48px after the one before it.
- Rows are separated by hairlines. There are no cards, because a border around everything makes nothing stand out.
- Corners are square, apart from controls (4px) and the ends of bars. Only what floats above the page has a shadow.
- Motion is limited to color and rotation when something changes state, and is off when the reader asks for less.

## 4. Ratings

| Mark | Word | Means |
| --- | --- | --- |
| Green circle | Green | No known problem |
| Yellow triangle | Yellow | A weakness |
| Red diamond | Red | A serious problem |
| Ringed question mark | Unverified | A key fact isn't public. A pale yellow background says there is a known weakness too |
| Grey dash | Not assessed | Not rated yet |

The shape carries the meaning as much as the color does. A mark always has its word next to it, a key above it (`RatingKey`), or a label for screen readers and a tooltip. Alerts use the diamond and the triangle for critical and high, and grey for the rest.

## 5. Charts

Pick the chart by the question it answers.

| Question | Component |
| --- | --- |
| How did it move? | `charts/time-series` (one or two series, 1M, 3M or 6M) |
| Which is biggest? | `charts/bar-list` |
| Is this number inside our limits? | `charts/gauge` (the colored zones are the rule) |
| How far up the scale is it, and is that enough? | `charts/ladder` (the bracket marks "good enough") |
| What do I get if I sell? | `charts/sell-bars` |
| When did things change? | `alerts/weekly-chart` (one block per change) |
| Which asset has which problem? | `risk/risk-matrix` |
| Who can do what? | `permissions/power-matrix` |

- Every value can be read without hovering: next to the mark, or in the table under the chart. A tooltip only repeats or adds.
- Bars start at zero. Two measures with different scales get two charts, never two axes.
- Text next to a chart is never in the color of the series. A line or a block next to it is.
- Charts are drawn on the server with SVG and HTML, without a library. The one exception is the contract map, which loads when someone asks for it.

## 6. Parts

| Where | What |
| --- | --- |
| `ui/section` | `PageTitle`, `Section`, `Sections`, `Pair` (two side by side), `More` (folds a long tail) |
| `ui/table` | Tables. Every `Td` takes the `label` of its column, for phones |
| `ui/select`, `ui/segmented` | One of many, one of a few |
| `ui/tip-layer` | One tooltip for the whole page. Put `data-tip="Title\nMore"` on any element |
| `data/facts` | One fact per line, with its source. `disclosed()` turns "not public" into a finding |
| `data/address` | Name, short address with a link to the explorer, copy button |
| `data/key-numbers` | The few numbers at the top of a profile. A linked label opens what is behind it |
| `risk/findings` | Header of a risk page, and the checks behind its rating, worst first |
| `asset/report-card` | The seven risks of one asset, with the first reason for each |

## 7. Words

Write for someone who has never bought a fund or read a contract. Short sentences, one idea each, and what it means for the holder first.

| Write | Not |
| --- | --- |
| A single key can create new tokens. | `MINTER_ROLE` assigned to an EOA |
| One key, no delay | EOA, no timelock |
| 2 of 5 signers, then a 2-day delay | 2/5 Safe behind a 48h TimelockController |
| Lending markets | DeFi exposure |
| Time to get cash | Settlement period |
| Not public | N/A, —, unknown |

- When a term can't be avoided, "How we rate" explains it under "Words we use".
- Sentences in ratings come from `lib/framework/`. Changing the words there must never change a rating.
- Dates are "5 Oct 2026". Money is "$2.38B". Times are in UTC.
- The disclaimer stays on every page. Green never means safe, and the site never says it does.

## 8. Small screens

- **Tables become records**: the name of the row, then each value under the name of its column. Nothing needs sideways scrolling on an asset page.
- The two matrices list their marks by name when the columns don't fit. Compare becomes one ranked list, with a menu for what to rank by.
- Lists of facts put the label above the value when their own column is narrow, whatever the size of the window.
- Anything you tap is at least 24px high, and the main controls 40px or more.

## 9. Before shipping a change

- Look at it at 390, 768, 1024 and 1440px. Long names (`AA_FalconXUSDC`), many accounts (mF-ONE has 63) and unknown values are where layouts break.
- Look at it with and without data: `SAMPLE_DATA=1` and `SAMPLE_DATA=0`.
- Use it with the keyboard only: every stop shows a focus ring, menus open with Enter and close with Escape, charts read out with the arrow keys.

## 10. Left out on purpose

A sidebar on every page, cards inside cards, rows of number tiles with icons, donuts, gradients, capital-letter labels above headings, icons as decoration, dark mode, and a single score.
