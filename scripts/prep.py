"""Build one daily table for Campi Flegrei: quake counts, weather, GPS uplift.

Sources (all public):
  STH station catalogue, Osservatorio Vesuviano, 2000-2021 (time, Md, no locations)
  INGV FDSN catalogue, 2020-2026 (time, lat, lon, depth, Md; complete from Md 1.0)
  Open-Meteo ERA5 daily weather at 40.83N 14.12E, 1950-2026
  Nevada Geodetic Laboratory GPS: LICO (caldera rim), POIS (Pozzuoli, 2016-2019)
"""
import json, glob, sys
from pathlib import Path
import numpy as np
import pandas as pd

D = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(exist_ok=True)

# --- STH catalogue ---------------------------------------------------------
rows = []
for line in (D / "ov/ct_fle_2000_2021.bin").read_text().splitlines():
    p = line.split()
    if len(p) >= 4 and p[0].isdigit() and len(p[0]) == 4:
        try:
            hh, mm = p[3].split(":")
            t = pd.Timestamp(int(p[0]), int(p[1]), int(p[2]), int(hh), int(mm))
        except ValueError:
            continue
        md = float(p[4]) if len(p) > 4 and p[4] != "ND" else np.nan
        rows.append((t, md))
sth = pd.DataFrame(rows, columns=["time", "md"])
sth.to_csv(OUT / "sth.csv", index=False)

# --- INGV FDSN catalogue ------------------------------------------------------
frames = []
for f in sorted(glob.glob(str(D / "ingv/*.txt"))):
    df = pd.read_csv(f, sep="|", comment=None)
    if len(df):
        frames.append(df)
ingv = pd.concat(frames)
ingv.columns = [c.strip("#") for c in ingv.columns]
ingv = ingv.rename(columns={"Time": "time", "Latitude": "lat", "Longitude": "lon",
                            "Depth/Km": "depth", "Magnitude": "md", "EventType": "etype"})
ingv["time"] = pd.to_datetime(ingv["time"], format="ISO8601")
ingv = ingv[ingv["etype"].fillna("earthquake") == "earthquake"]
ingv = ingv[["time", "lat", "lon", "depth", "md"]].sort_values("time").reset_index(drop=True)
# keep caldera events only: depth <= 8 km and within 7 km of RITE (drops a 450 km slab event and edge events)
_d = np.hypot((ingv.lat - 40.8213) * 111.2, (ingv.lon - 14.1212) * 111.2 * np.cos(np.radians(40.82)))
ingv = ingv[(ingv.depth <= 8) & (_d <= 7)].reset_index(drop=True)
ingv.to_csv(OUT / "ingv.csv", index=False)

# --- weather ---------------------------------------------------------------
w = json.load(open(D / "weather.json"))["daily"]
wx = pd.DataFrame(w).rename(columns={"time": "date", "precipitation_sum": "rain",
                                     "temperature_2m_mean": "tmean", "temperature_2m_max": "tmax",
                                     "temperature_2m_min": "tmin", "et0_fao_evapotranspiration": "et0"})
wx["date"] = pd.to_datetime(wx["date"])
wx = wx.drop(columns=["rain_sum"]).set_index("date")

# --- GPS -------------------------------------------------------------------
def gps(site):
    g = pd.read_csv(D / f"{site}.tenv3", sep=r"\s+")
    g["date"] = pd.to_datetime(g["YYMMMDD"], format="%y%b%d")
    g["up_m"] = g["u0(m)"] + g["____up(m)"]
    return g.set_index("date")["up_m"]

lico, pois = gps("LICO"), gps("POIS")

# --- daily table -------------------------------------------------------------
days = pd.date_range("2000-01-01", "2026-12-27", freq="D")
tab = wx.reindex(days)
for name, cat in [("sth", sth), ("ingv", ingv)]:
    for m in [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0]:
        sub = cat[cat["md"] >= m]
        c = sub.groupby(sub["time"].dt.floor("D")).size()
        tab[f"{name}_m{m:.1f}"] = c.reindex(days).fillna(0).astype(int)
    tab[f"{name}_maxmd"] = cat.groupby(cat["time"].dt.floor("D"))["md"].max().reindex(days)
tab["lico_up"] = lico.reindex(days)
tab["pois_up"] = pois.reindex(days)
tab.index.name = "date"
tab.to_csv(OUT / "daily.csv")

print("STH events", len(sth), sth.time.min(), sth.time.max(), "ND md:", sth.md.isna().sum())
print("INGV events", len(ingv), ingv.time.min(), ingv.time.max())
print("weather", wx.index.min(), wx.index.max(), "missing rain", wx.rain.isna().sum())
print("LICO", lico.index.min(), lico.index.max(), len(lico), "POIS", pois.index.min(), pois.index.max())

# overlap check 2020-2021
ov = tab.loc["2020-01-01":"2021-12-31"]
for m in ["1.0", "1.5", "2.0"]:
    print(f"2020-21 Md>={m}: STH {ov[f'sth_m{m}'].sum()}  INGV {ov[f'ingv_m{m}'].sum()}")
yr = tab.groupby(tab.index.year)[["sth_m0.0", "sth_m1.0", "sth_m2.0", "sth_m3.0", "ingv_m1.0", "ingv_m2.0", "ingv_m3.0"]].sum()
yr["rain"] = tab.groupby(tab.index.year)["rain"].sum().round()
print(yr.to_string())
# magnitude-frequency for STH by period, to find completeness
for a, b in [("2000", "2011"), ("2012", "2017"), ("2018", "2021")]:
    s = sth[(sth.time >= a) & (sth.time < str(int(b) + 1))]["md"].dropna()
    h = np.histogram(s, bins=np.arange(-1.5, 4.1, 0.25))[0]
    print(a, b, "counts per 0.25 Md bin from -1.5:", h.tolist())
