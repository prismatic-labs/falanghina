"""Quakes of magnitude 3 or more per year for the yearly charts (DATA.annual.q3; null before 1983, when the catalogue begins).
1983 to 2023: the Osservatorio Vesuviano's catalogue (GOSSIP, gossip_all.parquet from the pozzuoli-bradyseism project; it holds
only Md >= 3 for 1983-84 and nothing for 1985-2004). 1985 to 2018: the INGV national catalogue lists no M >= 3 within 7 km of
Pozzuoli, so those years are 0. 2024 on: the INGV event service, which carries the Observatory's magnitudes (as the story's diamonds)."""
import sys, json, datetime as dt
import pandas as pd
gossip, site = sys.argv[1], sys.argv[2]
g = pd.read_parquet(gossip); gy = pd.to_datetime(g["time"]).dt.year
d = json.load(open(f"{site}/data.json"))
T0 = dt.datetime(2000, 1, 1); ing = d["catalogues"]["ingv"]
iy = pd.Series([(T0 + dt.timedelta(minutes=t)).year for t in ing["t"]]); im = pd.Series(ing["mag"]) / 100
q = {}
for y in d["annual"]["years"]:
    if y < 1983: q[y] = None
    elif y < 2024: q[y] = int(((gy == y) & (g["MD"] >= 3)).sum())
    else: q[y] = int(((iy == y) & (im >= 3)).sum())
d["annual"]["q3"] = [q[y] for y in d["annual"]["years"]]
json.dump(d, open(f"{site}/data.json", "w"), separators=(",", ":"))
print({y: v for y, v in q.items() if v})
a = pd.DataFrame({"rain": d["annual"]["rain"], "temp": d["annual"]["temp"]}, index=d["annual"]["years"])
print("rain mean", round(a.rain.mean()), "| 1983-84", a.rain.loc[1983:1984].round().tolist(), "| 2019-25 mean", round(a.rain.loc[2019:2025].mean()), "| 2005-25 mean", round(a.rain.loc[2005:2025].mean()))
r = a.rain.rank(pct=True); print("rain pct 1982-84", r.loc[1982:1984].round(2).tolist(), "| 2019-25", r.loc[2019:2025].round(2).tolist())
t = a.temp.rank(pct=True); print("temp pct 1983-84", t.loc[1983:1984].round(2).tolist(), "| 2019-25", t.loc[2019:2025].round(2).tolist(), "| temp mean", round(a.temp.mean(), 2))
