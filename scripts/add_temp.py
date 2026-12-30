"""Add yearly mean temperature (ERA5 via Open-Meteo, same grid cell and elevation as the rain) to DATA.annual.temp."""
import json, sys
import pandas as pd
a = json.load(open("data/temp_1940.json"))["daily"]; a = pd.Series(a["temperature_2m_mean"], index=pd.to_datetime(a["time"]))
b = json.load(open("data/weather.json"))["daily"]; b = pd.Series(b["temperature_2m_mean"], index=pd.to_datetime(b["time"]))
t = pd.concat([a.loc[:"1949"], b]).dropna()
ann = t.groupby(t.index.year).mean().loc[1940:2025]
cnt = t.groupby(t.index.year).size().loc[1940:2025]
print("days per year min", cnt.min())
d = json.load(open("site/data.json"))
assert d["annual"]["years"] == ann.index.tolist()
d["annual"]["temp"] = [round(v, 2) for v in ann.values]
json.dump(d, open("site/data.json", "w"), separators=(",", ":"))
print("mean 1940-2025", round(ann.mean(), 2), "| coolest", ann.nsmallest(5).round(2).to_dict(), "| warmest", ann.nlargest(5).round(2).to_dict())
for a0, a1 in [(1950, 1952), (1969, 1972), (1982, 1984), (2005, 2025)]:
    v = ann.loc[a0:a1].mean(); pct = (ann < v).mean()*100
    print(f"{a0}-{a1}: mean {v:.2f}, rank pct {pct:.0f}")
dec = ann.groupby(ann.index // 10 * 10).mean().round(2); print(dec.to_dict())
print("1961-1990 mean", round(ann.loc[1961:1990].mean(), 2), "| 2016-2025 mean", round(ann.loc[2016:2025].mean(), 2))
r = sorted(ann.items(), key=lambda kv: kv[1])
print("rank of 1969..1972, 1982..1984 among 86 (1=coolest):", {y: [k for k, (yy, _) in enumerate(r, 1) if yy == y][0] for y in [1950,1951,1952,1969,1970,1971,1972,1982,1983,1984]})
