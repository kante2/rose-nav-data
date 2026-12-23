# ROSE-Nav Data

[Open dataset](https://kante2.github.io/rose-nav-data/?lang=en) · [Policy comparison](https://kante2.github.io/rose-nav-data/?lang=en#results) · [Full results](https://kante2.github.io/rose-nav-data/evaluation.html?lang=en) · [한국어 설명서](./README.ko.md) · [Project](https://kante2.github.io/ROSE_Nav/)

Explore 60 indoor navigation queries across two simulated homes from the [CMU VLN Challenge](https://www.ai-meets-autonomy.com/cmu-vln-challenge). Compare five policies on counting objects (Q1), finding objects (Q2) and following two-step instructions (Q3). Replay routes for the same query and seed to see how each policy explored the scene. The [interim paper’s results](https://kante2.github.io/ROSE_Nav/#results) compare the five policies in each home. To reproduce Table 1, use [revision 26e1f4c](https://github.com/kante2/rose-nav-data/tree/26e1f4cc080b1b39ba095c3cc35d3a5e5c17531f) with equal query weights, Near success and height-aware coverage.

[![Recorded route and results for ROSE-Nav Data](preview.png)](https://kante2.github.io/rose-nav-data/?lang=en)

**2026-12-23 16:57 KST · Five seeds per query** · All 1,500 trials have scores and match across all five policies. [View seed coverage](https://kante2.github.io/rose-nav-data/evaluation.html?lang=en#all).

[Combined, HB1 and HB2 results](https://kante2.github.io/rose-nav-data/evaluation.html?lang=en&layout=homes&weight=question#all) · [Paper tables in PDF, Excel and LaTeX](https://kante2.github.io/rose-nav-data/?lang=en#tables)

We reran 21 trials after API call errors, matching each home, query, policy and seed. All 21 reruns replaced the [previous results](https://github.com/kante2/rose-nav-data/tree/d249ed754640bf8f1a4d5288553473460d7cbb7b) under the same trial IDs regardless of outcome.

Q1 reports **Accuracy (Acc.)**, the percentage of trials with an exact count. Q2 and Q3 report **Success Rate (SR)**, the percentage of trials completed successfully within 600 s. The web tables, replays and paper downloads use the same success criteria.

- **Q2** accepts a correct location or a submitted position within 2 m of the center of any accepted target in the horizontal plane.
- **Q3** requires completing both stages in order. In each stage, the robot must come within 2 m of the target’s footprint.

The results CSV includes unrounded means and sample SDs across queries. To reproduce these results from the full archive, use `criterion=near` in `metrics.csv` and `s_near` for Q2 and Q3 in `trials.csv`.

## ROSE-Nav R2 parameter sensitivity

[Compare settings](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=en) · [Object weight λ](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=en&factor=lambda) · [Grid resolution](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=en&factor=grid) · [Summary CSV](./data/sensitivity_summary.csv) · [Trial CSV](./data/sensitivity_trials.csv)

This separate study has 240 trials across 12 queries, two seeds (3 and 4) and ten settings. We varied one parameter at a time from the R2 baseline of λ = 5, α_room = 0.7, α_view = 45° and 0.20 m cells. We compared λ = 3, 5, 7 and 10. We collected the λ = 10 and 0.15 m and 0.25 m grid trials in follow-up experiments. All comparisons use the same 24 baseline trials. The main benchmark excludes all sensitivity trials.

The summary contains 90 rows covering both homes together and each home separately. Filter the `scope` column to `all` for the 30 combined rows. In both files, `setting` identifies the configuration. The trial key is `setting`, `question_id`, `seed`. Q1 uses exact count accuracy. Q2 and Q3 use final SR under the same criteria as the main results. In this study `ofc_pct` and `auc` use height-aware coverage. The `_sd` fields show sample SD across query means. The `delta_pp` field measures the change in accuracy or SR in percentage points. The `gained` and `lost` counts compare each query and seed against the baseline.

Each setting has only eight trials per task across both homes. One outcome changes the rate by 12.5 percentage points. Some queries came from a pool screened with R2. Interpret differences as descriptive results on these two homes.

## Downloads

| File | Contents | Key fields |
| --- | --- | --- |
| [questions.csv](https://kante2.github.io/rose-nav-data/data/questions.csv) | 60 scene-specific queries | question_id, tag, scene, task, query, trials, common_trials |
| [trials.csv](https://kante2.github.io/rose-nav-data/data/trials.csv) | 1,500 scored trials | id, question_id, policy, seed, common, task outcomes |
| [metrics.csv](https://kante2.github.io/rose-nav-data/data/metrics.csv) | 3,510 rows covering nine scopes and two success criteria | scope, weighting, criterion, task, policy, metric, mean, seed_sd, valid_groups, question_sd |

All three files are UTF-8 CSVs. Join queries and trials on `question_id`. The 60 queries contain 59 distinct English prompts because a prompt evaluated in two homes counts separately in each. Blank fields indicate missing or inapplicable values. Zero is a valid score. Switching the interface language preserves the original queries and data.

For reproducible comparisons, record the [dataset commit](https://github.com/kante2/rose-nav-data/commits/main/) used for your download. Each [project revision](https://github.com/kante2/ROSE_Nav) pins its dataset commit in the `rose-nav-data` submodule. The project site can briefly show the previous release while it syncs.

## Evaluation set

| Home | Versions | Q1 | Q2 | Q3 | Queries | Scored trials | Matched trials |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 + v48 | 10 | 10 | 10 | 30 | 750 | 750 |
| Home Building 2 | v39 + v49 | 10 | 10 | 10 | 30 | 750 | 750 |
| **Total** | | **20** | **20** | **20** | **60** | **1,500** | **1,500** |

<details>
<summary>Counts by version</summary>

| Home | Version | Q1 | Q2 | Q3 | Queries | Scored trials | Matched trials |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 | 4 | 6 | 5 | 15 | 375 | 375 |
| Home Building 1 | v48 | 6 | 4 | 5 | 15 | 375 | 375 |
| Home Building 2 | v39 | 6 | 6 | 6 | 18 | 450 | 450 |
| Home Building 2 | v49 | 4 | 4 | 4 | 12 | 300 | 300 |

</details>

The policies are SysNav, Frontier, Room, Hull and ROSE-Nav R2 (`room_hull_R2`). We evaluated every query on seeds 0–4. **We selected added queries in ROSE-Nav pilot runs** on seeds 0 and 1, and sometimes 2. We evaluated v48 and v49 first on seeds 3 and 4, then evaluated them on seeds 0–2. These additional trials overlap with screening seeds. We exclude pilot recordings from evaluation. Use the Original and Added filters to inspect the sets separately. Results cover two development environments. Generalization to new environments or official challenge trials requires additional evaluation.

The last three v48 queries concern bathroom sinks, plants in a bedroom with a wall-mounted air conditioner and navigation from a sink to a bedroom plant. Find their trials using IDs `v48-q1-59`, `v48-q1-60` and `v48-q3-61` in the `question_id` column.

Each home has six original and four added Q2 queries. After reviewing the results, we excluded the v39 coffee-table kettle query across all policies and seeds. It succeeded in all 25 trials and had the shortest mean completion time among HB2 Q2 queries (18.78 s). The retired ID `v39-q2-24` remains unused to preserve old replay links.

## Means and standard deviations

Combined results keep the home, task, query and seed combinations scored for all five policies. Filter `trials.csv` on `common=True` to reproduce this selection. All rows in this release meet the matching condition. Each query receives equal weight in combined results. For conditional metrics the same trial weights apply to the numerator and denominator.

| Default view | weighting | SD field | valid_groups |
| --- | --- | --- | --- |
| Combined | question | question_sd | Queries with valid scores |
| Single version | seed | seed_sd | Seeds with valid scores |

For combined results we compute one score per query from its matched seeds, then the sample SD of these scores. Individual versions report the sample SD across seeds. An SD requires a defined mean and at least two valid groups. Rates use percent for the mean and percentage points for the SD. Time is in seconds and MAE is in objects. For AT, MAE and conditional SR, the mean uses eligible trials and each query with a defined conditional score contributes once to the SD across queries.

## Scoring and trial fields

| Fields | Meaning |
| --- | --- |
| gt, pred, valid_response, correct, abs_err, tau | Q1 ground-truth count, submitted count, validity, exact match, absolute error and response time. Missing or invalid answers take 600 s. The score compares counts. It does not separately verify detection in the named room. |
| s_near, s_strict | Q2 and Q3 success within 600 s. Near includes successes within 2 m. Strict uses the original success criterion. |
| path_length_m, elapsed_s | Q2 and Q3 distance in meters and elapsed time in seconds. AT averages successful trials only. |
| loc, distance | Q2 first 3D position submitted within 600 s, scored at 0.5 m from the closest acceptable object center, and its distance in meters. |
| first_near, first_strict, entry | Q3 first-goal success and time to enter the first goal room. Entry time applies to trials starting outside that room, with 600 s assigned for no entry. |
| ofc_pct | Original object footprint coverage (OFC) over the entire recorded route and all acceptable objects. |
| coverage, auc | Original 2D OFC(T) and normalized AUC. |
| planar_coverage, planar_auc | 2D OFC(T) and AUC using the same ground-truth objects as the height-aware model. |
| height_coverage, height_auc | OFC(T) and AUC accounting for camera and object height. |

Q3 **final SR** requires reaching both goals in order. [Q3 stages](https://kante2.github.io/rose-nav-data/?lang=en&stat=steps#results) reports room entry time, stage 1 SR and conditional SR. Conditional SR measures second-goal success among trials that reached the first goal.

## Interpreting coverage

OFC(T) measures the fraction of target footprint points with a viewing opportunity within the time budget. AUC is the time average of cumulative coverage, so earlier observations score higher. Both use a 0–100 scale. Q1 and Q2 use up to 420 s of exploration. Q3 uses 600 s across both stages. When any one of several objects qualifies, each visibility model uses the highest-AUC object per stage for both measures. Ties favor higher OFC(T), then the smaller ID.

To isolate the effect of height, compare matched-ground-truth 2D coverage with height-aware coverage. Both include object IDs 85 and 213 for the 25 red pillow trials in Home Building 2. The original 2D evaluation lacked these IDs and has blank coverage fields for those trials. Task success is unchanged.

The 2D model projects the point cloud at heights of 0.35–0.80 m onto the floor plane. The height-aware model traces rays from the camera at 0.85 m to footprint points at the object’s center height. A structural wall or a point within ±5 cm of the ray height in an intervening 5 cm cell blocks the ray. These metrics estimate geometric viewing opportunities. They do not check vertical field of view, image visibility or actual detection.

## Replaying and downloading routes

Select a query, seed and policy in [Replay](https://kante2.github.io/rose-nav-data/?lang=en#replay) and choose **Route CSV** for relative times in seconds and planar coordinates in meters. The white dot marks the start and the pink dot tracks the robot. The last recorded position can precede the actual answer or completion time.

The `routes` folder holds one JSON file per query. Each trial ID maps to samples of [relative time in hundredths of a second, x in cm, y in cm]. Stops retain both endpoints. In `data/evaluation.json`, `curve`, `planar_curve` and `height_curve` store [time in seconds, coverage increment in percentage points]. An omitted `planar_curve` matches `curve`. The maps use downsampled indoor point clouds for visualization.
