# Did the quakes deepen within each zone, or did the mix shift towards the deeper west zone? (run 2026-12-30)

Script: depth_by_zone.py. Data: the detailed catalogue of Tan and colleagues (January 2022 to 20 March 2025), magnitude 0 or more (22,227 quakes), split into the site's three zones by the boundaries in site/data.json. The story compares the first half of 2022 with the second half of 2024; so does this test. Question raised by Codex in review. Rerun the same day with depths at full precision (in metres, from scripts/add_precision.py): the numbers moved by 0.01 at most.

Median depth (km) and number of quakes by half-year:

| Half-year | North-east | East | West | All | West share |
|---|---:|---:|---:|---:|---:|
| 2022 H1 | 1.56 (695) | 2.61 (123) | 3.00 (95) | 1.71 (913) | 10% |
| 2022 H2 | 1.64 (711) | 2.66 (209) | 2.92 (55) | 1.76 (975) | 6% |
| 2023 H1 | 1.73 (1,484) | 2.68 (510) | 2.85 (259) | 1.99 (2,253) | 11% |
| 2023 H2 | 1.86 (1,957) | 2.69 (784) | 2.87 (415) | 2.10 (3,156) | 13% |
| 2024 H1 | 1.93 (3,668) | 2.71 (1,087) | 3.00 (1,187) | 2.20 (5,942) | 20% |
| 2024 H2 | 2.09 (1,704) | 2.77 (684) | 2.96 (531) | 2.29 (2,919) | 18% |
| 2025, to 20 March | 1.74 (4,101) | 2.76 (1,045) | 2.95 (923) | 2.04 (6,069) | 15% |

Change in median depth from 2022 H1 to 2024 H2, with the 95% interval from resampling whole days (quakes come in swarms), 2,000 times:
- All quakes +0.58 km [+0.46, +0.73].
- North-east +0.54 [+0.23, +0.68]. East +0.16 [+0.05, +0.83]. West -0.04 [-0.25, +0.60].
- With 2022 H1 depths in each zone and the 2024 H2 mix of zones the median is 1.80 km (+0.10). With 2024 H2 depths and the 2022 H1 mix it is 2.23 km (+0.53 [+0.37, +0.67]).
- On means, where the parts add up: +0.375 km = +0.247 within zones + 0.128 from the mix.
- Zone shares 2022 H1 to 2024 H2: north-east 76% to 58%, east 13% to 23%, west 10% to 18%.

Check against changes in detection (magnitude 1 or more, 2,614 quakes; small deep quakes are harder to record): all +0.40 [+0.19, +0.73]; north-east +0.38 [+0.15, +0.68]; east -0.01; west -0.15 [-0.38, +0.04]. Mix only +0.17, within only +0.33. On means +0.293 = +0.124 within + 0.169 mix.

Early 2025: the north-east median falls to 1.74 km because of the shallow swarm of 16 to 18 February 2025 (February median 1.62 km, 3,127 quakes). Without the five busiest north-east days of 2025 (5 February and 16 to 19 February) the north-east median for 2025 is 1.99 km.

Verdict: most of the deepening happened within the zones, mainly in the north-east zone under Solfatara and Pisciarelli, which deepened by about half a kilometre. The west zone grew and showed no clear change in depth. With all quakes, the 2024 mix alone moves the median by +0.10 km and the 2024 depths within zones alone by +0.53 km, out of +0.58. With magnitude 1 or more the mix weighs more: +0.17 and +0.33 km, out of +0.40. With medians the two parts need not add up. The north-east deepening holds in both.
