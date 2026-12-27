# ArchLang Kitchen

**The dishwasher leaves 750 mm in front of the sink. The plan asks for 1,000 mm. Where can it go?**

[Download the example](https://github.com/ChanMeng666/archlang-kitchen/archive/refs/heads/main.zip) · [Change the ranking](#add-a-ranking-in-one-function) · [简体中文](docs/zh.md)

Unzip the project and open **index.html**. Choose a layout or slide the dishwasher along the wall. Switch between the working area and the drawing that [ArchLang](https://github.com/ChanMeng666/archlang) produced. Save a standard `.arch` plan or export the measurements as JSON. The included report works offline in English and Chinese, with no installation.

![Balanced layout moves the dishwasher 800 mm to the right. The sink has the requested 1,000 mm of clearance and the appliance centre is 500 mm from the supplied connection.](docs/kitchen.png)

## One plan, three answers

The [original plan](galley.arch) places the sink from x = 1500 to 2300. The opposing appliance is 600 mm wide. Its left edge can stop at 900 or start at 2300 without entering the working strip. Of 41 positions sampled at 100 mm intervals, 13 obstruct the strip and 28 pass the example checks.

| Choice | Left edge | Movement | Offset from connection | Verified clearance |
|---|---:|---:|---:|---:|
| Original | 1500 | 0 | 1300 | 750 |
| Least movement | 900 | 600 | 1900 | 1000 |
| Closest connection | 2800 | 1300 | 0 | 1000 |
| [Balanced](balanced.arch) | 2300 | 800 | 500 | 1000 |

All values are in millimetres. Balanced minimises the larger of movement and offset. Its only edit is the dishwasher's x coordinate. The declared depth in this example caps the clearance reading. The offset is the horizontal distance from the appliance centre to a point supplied by the project, measured along the lower wall.

## Run a study

Use Node.js 22 or later and npm. A checkout of the compiler, API keys and a server are unnecessary.

```sh
git clone https://github.com/ChanMeng666/archlang-kitchen.git
cd archlang-kitchen
npm ci --ignore-scripts
npm test
node kitchen.mjs galley.arch 3100 my-study.html
node service.mjs balanced.arch 3100
```

The first command after the tests writes a new offline report and prints candidate measurements as JSON. Choose a fresh output name for each run. Omit the output path for JSON alone. The report includes all candidate sources and drawings, so share it only when you can share the plans.

The second program reads the saved plan independently. The balanced placement gives `{"center":2600,"pointX":3100,"offset":500}`. It needs no ranking code or report. Both programs import ArchLang from the published package root.

For both commands, enter the connection's x coordinate as a decimal integer in millimetres. If the connection is unknown, replace `3100` with `-` or omit the coordinate when you don't need a report. The offset will be `null`.

## Add a ranking in one function

Append this object to the array in [strategies.mjs](strategies.mjs).

```js
{ key: 'target', title: 'Near my target', zh: '靠近指定点', score: row => Math.abs(3200 - row.x) },
```

Run `node kitchen.mjs galley.arch 3100 mine.html` and open the new report. The additional option should select x = 3200. Change 3200 to 1500 and try a fresh output name. The target now conflicts with the sink, so the nearest passing choice is 900. Lower scores win, with ties broken by movement and then x. Return `null` when a fact you need is missing.

`npm test` checks that `index.html` matches the current rankings. After experimenting, remove the extra row before running the tests. To keep the ranking, run `npm run demo` to regenerate `index.html` first.

| File | Role |
|---|---|
| [layout.mjs](layout.mjs) | Reads the resolved geometry, edits one literal coordinate and compiles, describes and checks each candidate. |
| [service.mjs](service.mjs) | Computes the offset from a standard plan and a separately supplied x coordinate. |
| [strategies.mjs](strategies.mjs) | Ranks only candidates that pass. Each scoring function gets a fresh copy of the measurements. |
| [report.html](report.html) and [report.mjs](report.mjs) | Render the bilingual report with the precomputed positions, diagnostics and compiler drawings. |
| [check.mjs](check.mjs) | Checks all positions using interval arithmetic, reopens the saved plan and exercises unsupported inputs. |

## Scope

This teaching example supports variations of the supplied single-room, rectangular galley in millimetres. Keep the top counter run, one top door, one high lower window, the named sink with an explicit front clearance and the literal 600 × 600 dishwasher on the opposite wall. Try changing `clear front 1000` to `clear front 2000` in a copy. No sampled position passes.

The 1000 mm target is a choice for this plan. A passing position satisfies the checks shown here. Pipe routing, installation access, appliance door swings, building codes and construction suitability require separate review.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for a small first change, the tests and how to update the demo. Issues and pull requests are welcome.

This project is maintained by Chan Meng in a separate repository from ArchLang. The discussion by gerontec in [ArchLang #1682](https://github.com/ChanMeng666/archlang/issues/1682) inspired the separation between public plan facts and application-specific optimisation. See also [gerontec's independent work](https://github.com/gerontec/archlang-section). The kitchen plans and search here were written for this example.

[MIT licence](LICENSE)
