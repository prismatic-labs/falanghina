"""Three figures in the Prismatic deck style."""
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm

OUT = Path(sys.argv[1])
FIG = OUT / "fig"
FIG.mkdir(exist_ok=True)
for f in Path.home().joinpath("Library/Fonts").glob("*.otf"):
    if "SpaceGrotesk" in f.name or "IBMPlexSans" in f.name:
        fm.fontManager.addfont(str(f))

SURF, INK, SEC, RULE, DIV = "#F6F8FB", "#141A24", "#4B5768", "#C4C6C8", "#DFE2E6"
BLUE, TEAL_LIGHT, TEAL_TEXT = "#3F5DAE", "#6FD0BA", "#1B6E64"
plt.rcParams.update({
    "font.family": "IBM Plex Sans", "font.size": 10.5, "text.color": INK,
    "axes.facecolor": SURF, "figure.facecolor": SURF, "axes.edgecolor": RULE,
    "axes.labelcolor": SEC, "xtick.color": SEC, "ytick.color": SEC,
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "grid.color": DIV, "grid.linewidth": 0.8, "axes.axisbelow": True,
})


def title(fig, kicker, head, sub):
    fig.text(0.06, 0.965, kicker.upper(), color=BLUE, fontweight="bold", fontsize=9.5, va="top")
    fig.text(0.06, 0.925, head, family="Space Grotesk", fontsize=17, va="top", color=INK)
    fig.text(0.06, 0.855, sub, fontsize=10, va="top", color=SEC)


def source(fig, text):
    fig.text(0.06, 0.025, text, fontsize=8, color=SEC)


wx = pd.read_csv(OUT / "weather_full.csv", parse_dates=["date"]).set_index("date")
tan = pd.read_csv(OUT / "tan_events.csv", parse_dates=["time"])
tan = tan[tan.ML >= 0]

# --- Figure 1: rain around strong quakes vs the same season --------------------
rng = np.random.default_rng(3)
days = pd.date_range("2022-01-21", "2025-03-20")
ev = sorted(set(tan[tan.ML >= 2.5].time.dt.floor("D")))
rain = wx.rain
lags = np.arange(-90, 31)


def curve(day_list):
    m = np.array([rain.reindex(d + pd.to_timedelta(lags, "D")).values for d in day_list])
    return pd.Series(m.mean(axis=0), index=lags).rolling(7, center=True, min_periods=1).mean().values


obs = curve(ev)
pools = [[x for x in days[(days >= d - pd.Timedelta(days=45)) & (days <= d + pd.Timedelta(days=45))] if x not in ev] for d in ev]
null = np.array([curve([p[rng.integers(len(p))] for p in pools]) for _ in range(1000)])
lo, hi = np.percentile(null, [5, 95], axis=0)

fig = plt.figure(figsize=(9, 5.6))
ax = fig.add_axes([0.08, 0.13, 0.86, 0.6])
ax.fill_between(lags, lo, hi, color=RULE, alpha=0.55, linewidth=0)
ax.plot(lags, obs, color=BLUE, linewidth=2)
ax.axvline(0, color=SEC, linewidth=1, linestyle=(0, (2, 2)))
ax.set_xlim(-90, 30)
ax.set_ylim(1.5, max(hi.max(), obs.max()) * 1.12)
ax.set_xlabel("Days from the strong quake (negative = before)")
ax.set_ylabel("Average daily rain, mm (7-day mean)")
ax.text(-88, 1.6, "grey band: 90% range for random days from the same season", color=SEC, fontsize=9.5, va="bottom")
ax.text(-58, obs[32] + 0.42, f"blue line: the {len(ev)} days with an ML 2.5+ quake", color=BLUE, fontsize=9.5)
ax.text(1.5, ax.get_ylim()[1] * 0.97, "quake day", color=SEC, fontsize=9, va="top")
title(fig, "Campi Flegrei · rain and strong quakes",
      "Rain before strong quakes looks like rain on any other day",
      "Average rain around each day with a magnitude 2.5+ quake, January 2022 to March 2025, against days\n"
      "within 45 days of it. A rain trigger would push the blue line above the grey band before day 0.")
source(fig, "Quakes: Tan et al. 2025, Science (machine-learning catalogue, Zenodo 16562216). Rain: ERA5 via Open-Meteo, 40.83 N 14.12 E.")
fig.savefig(FIG / "1_rain_before_strong_quakes.png", dpi=200)
plt.close(fig)

# --- Figure 2: depth and the chance of a strong quake ---------------------------
bands = [(0, 1.0), (1.0, 1.5), (1.5, 2.0), (2.0, 2.5), (2.5, 3.0), (3.0, 8)]
rows = []
for a, b in bands:
    s = tan[(tan.DEPTH >= a) & (tan.DEPTH < b)]
    rows.append((f"{a:.1f}–{b:.1f} km" if b < 8 else "3.0 km +", len(s), (s.ML >= 2.5).sum()))
r = pd.DataFrame(rows, columns=["band", "n", "k"])
r["per1000"] = 1000 * r.k / r.n
fig = plt.figure(figsize=(9, 5.4))
ax = fig.add_axes([0.16, 0.13, 0.76, 0.6])
y = np.arange(len(r))
ax.barh(y, r.per1000, color=BLUE, height=0.62)
ax.set_yticks(y, r.band)
ax.invert_yaxis()
ax.grid(axis="y", visible=False)
for yi, (v, k, n) in enumerate(zip(r.per1000, r.k, r.n)):
    ax.text(v + 0.12, yi, f"{v:.1f}   ({k} of {n:,})", va="center", fontsize=9.5, color=INK)
ax.set_xlim(0, r.per1000.max() * 1.45)
ax.set_xlabel("Quakes reaching magnitude 2.5 or more, per 1,000 quakes")
ax.set_ylabel("Hypocentre depth")
title(fig, "Campi Flegrei · geometry",
      "Quakes shallower than 1.5 km rarely grow to magnitude 2.5",
      "All 22,227 relocated quakes of magnitude 0 or more, January 2022 to March 2025, by depth below sea level.\n"
      "Almost every quake that reached magnitude 2.5 started deeper than 1.5 km.")
source(fig, "Quakes: Tan et al. 2025, Science (machine-learning catalogue, Zenodo 16562216).")
fig.savefig(FIG / "2_depth_and_strong_quakes.png", dpi=200)
plt.close(fig)

# --- Figure 3: annual rain since 1940 and the uplift episodes -------------------
ann = pd.read_csv(OUT / "annual_rain.csv", index_col=0).iloc[:, 0]
fig = plt.figure(figsize=(9, 5.4))
ax = fig.add_axes([0.08, 0.13, 0.82, 0.6])
episodes = [(1950, 1952, "1950–52\n0.5–0.75 m"), (1969, 1972, "1969–72\n1.7 m"),
            (1982, 1984, "1982–84\n1.8 m"), (2005, 2026, "2005 to now\n1.4 m to 2024")]
top = ann.max() * 1.22
for a, b, lab in episodes:
    ax.axvspan(a - 0.5, b + 0.5 if b < 2026 else 2025.5, color=TEAL_LIGHT, alpha=0.28, linewidth=0)
    ax.text(a, top * 0.985, lab, color=TEAL_TEXT, fontsize=9, va="top")
ax.bar(ann.index, ann.values, color=BLUE, width=0.72)
ax.axhline(ann.mean(), color=SEC, linewidth=1, linestyle=(0, (3, 2)))
ax.text(2026.6, ann.mean(), f"mean\n{ann.mean():,.0f} mm", color=SEC, fontsize=9, va="center", clip_on=False)
ax.set_xlim(1939, 2026)
ax.set_ylim(0, top)
ax.set_ylabel("Rain per year, mm")
ax.grid(axis="x", visible=False)
title(fig, "Campi Flegrei · the long view",
      "Wet years do not line up with the start of each uplift",
      "Yearly rain at the caldera since 1940, with the four uplift episodes shaded and their uplift at Pozzuoli.\n"
      "The three years before each onset ranged from the 19th to the 85th percentile of all three-year spells.")
source(fig, "Rain: ERA5 via Open-Meteo (less reliable before 1979). Uplift: Petrosino et al. 2021; Vanorio et al. 2025; RITE GPS, De Martino et al. 2025 (Zenodo, 2005 to 2024).")
fig.savefig(FIG / "3_rain_since_1940_and_uplift.png", dpi=200)
plt.close(fig)
print("saved", sorted(p.name for p in FIG.glob("*.png")))
