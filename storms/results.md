# Test 3: storms or rain before the strong quakes (run 2026-12-30, corrected the same day)

Script: storms_test.py. Data: rain from ERA5 via Open-Meteo (data/weather.json); hourly mean sea-level pressure and wind gusts from the Open-Meteo archive at 40.8787 N 14.0825 E; daily maximum wave height from the Open-Meteo Marine API at 40.75 N 14.08 E (from October 2021). Quakes: the Osservatorio Vesuviano magnitudes, as on the site: its own catalogue for 2022 and 2023, the INGV event service from 2024 (site/data.json). Each value over the 7 days before a day, ranked against the same calendar window in the other years 2000 to 2025 (waves: same calendar month, other years from 2021), ties half. Null: all quake dates shifted together, 5,000 times, two-sided.

Correction. The first run took every year from the INGV event service, whose magnitudes until 2023 are the national bulletin's, usually 0.8 lower than the Observatory's on the same quake (median over 40 Observatory records matched to 39 INGV quakes: two Observatory records of 15 April 2023 match the same INGV quake). It missed the 4.2 of 27 September 2023 and the 4.0 of 2 October 2023, and found 10 days of magnitude 4 or more instead of 12. With those two days back the rain result weakens: p goes from 0.010 to 0.062, and with days matched on pressure from 0.038 to 0.190. Codex found the mismatch in review.

Md 4 or more, 12 days, 2023-06 to 2026-12 (all days in brackets):
- Rain 0.67 (0.54), p 0.062.
- Mean pressure 0.44 (0.52), p 0.33. Lowest pressure 0.49 (0.52), p 0.73. Largest 24-hour drop 0.41 (0.48), p 0.33. Highest waves 0.55 (0.50), p 0.52. Strongest gusts 0.76 (0.68), p 0.24 (exploratory).
- Rain within thirds of pressure: +0.08 against +0.13 unmatched, p 0.19. Waves within thirds of rain: -0.01, p 0.92.

Md 3.5 or more (29 days) and Md 3 or more (65 days): no variable differs from ordinary days at p 0.05. The closest is the largest 24-hour pressure drop, which is smaller than usual before these quakes (p 0.081 and 0.061), the opposite of a storm.

Verdict by the rule fixed in advance: storms do not explain the rain hint, because pressure and waves show nothing at any magnitude. The rain hint itself is weaker than the first run said. With all 12 quakes of magnitude 4 or more it is p 0.062, it falls to p 0.19 when days are matched on pressure, and it is absent at magnitude 3.5 and 3. We read this as no evidence that rain sets off the strong quakes.
