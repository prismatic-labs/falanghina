# Falanghina

Where the earthquakes at Campi Flegrei happen, and whether rain or temperature has anything to do with them. A website in English and Italian by Prismatic Labs, with the analyses behind it.

Live at https://prismatic-labs.github.io/falanghina/. Every push to `main` publishes `site/` there.

## The website (`site/`)

- `index.html`: the scrolling story. Every word is in `story-text.js`, the drawing in `story.js`, the styles in `style.css` and `story.css`.
- `explore.html`: the data explorer (`app.js`, words in `explore-text.js`).
- `research.html`: active research, for now a "coming soon" page.
- `data.json`: every number the pages draw, built by `scripts/prep_site.py` and the `scripts/add_*.py` steps.

To view it: `python3 -m http.server 8765 --directory site`, then open http://127.0.0.1:8765.

## Analyses

- `scripts/prep.py data out` and `scripts/prep2.py data out`: daily tables.
- `scripts/weather_test.py out 1000 {cf|ctrl|sens|tan|all}`: negative binomial or binary GLM; the baseline is a time spline (standing in for uplift), annual harmonics, day of week and recent activity; weather is tested against surrogates where each year's weather comes from a random year since 1950.
- `scripts/strong.py out data` and `scripts/strong_tan.py out`: strong quakes, geometry, b-values, a forecast test, rain before uplift onsets.
- `scripts/pre_quake_*.py`, `spotlight/days_before.py`: rain and temperature in the days before strong quakes.
- `uplift/`: does the speed of the ground's rise come before strong quakes? Uses the RITE GPS series on Zenodo (2000 to 2024) and the Osservatorio Vesuviano catalogue.
- `storms/`: is the rain before strong quakes really storms? Results in `storms/results.md`.
- `depth/`: did the quakes deepen within each group, or did the deeper west group grow? Results in `depth/results.md`. Both are written up on the Active research page.
- `scripts/story_some.mjs`, `view_shot.mjs`, `scroll_test.mjs`: screenshots and a scroll check of the pages, with headless Chrome.

Run Python with `-I`. The analyses write their results to `out/`, which is not in git.

## Data (`data/`, not in git)

All public:

- `ingv/YYYY.txt`: INGV FDSN event service, box 40.74-40.90 N, 14.00-14.26 E.
- `ov/`: Osservatorio Vesuviano station catalogues (Campi Flegrei 2000-2021; Vesuvius as a control).
- `tan2025/`: Tan et al. 2025, Science, machine-learning catalogue (Zenodo 16562216), January 2022 to March 2025.
- `weather.json`, `weather_1940.json`: ERA5 daily through Open-Meteo at 40.83 N, 14.12 E.
- `*.tenv3`: Nevada Geodetic Laboratory GPS.
- `downloads/`: hourly pressure and gusts, waves, the ERA5 series for the yearly charts, and the figure the caldera rims are traced from.

The Osservatorio Vesuviano catalogue since 1983 is read from `~/prismaticlabs-codebase/website/pozzuoli-bradyseism/data/gossip_all.parquet`.
