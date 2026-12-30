"""Yearly rain and mean temperature, 1940 to 2025, from ERA5 alone (DATA.annual.rain, DATA.annual.temp).
Open-Meteo's default ("best match") series mixes in the ECMWF IFS model from 2017, which at this point reads
about 0.3 C cooler and about 100 mm a year drier than ERA5: a step in the middle of a long series. ERA5 alone has none.
Download: archive-api.open-meteo.com/v1/archive?latitude=40.83&longitude=14.12&start_date=1940-01-01&end_date=2026-12-27
          &daily=temperature_2m_mean,precipitation_sum&timezone=Europe%2FRome&models=era5
The daily series since 2022 used for single days stays the default one, which has the finer model for recent years.

Usage: python -I add_annual_era5.py <era5.json> <site dir> [--dry]"""
import sys, json
import pandas as pd
src, site = sys.argv[1], sys.argv[2]
dry = "--dry" in sys.argv
e = json.load(open(src))["daily"]
df = pd.DataFrame({"rain": e["precipitation_sum"], "temp": e["temperature_2m_mean"]}, index=pd.to_datetime(e["time"]))
df = df.loc["1940":"2025"]
n = df.groupby(df.index.year).count()
assert (n.rain >= 365).all() and (n.temp >= 365).all(), n[(n.rain < 365) | (n.temp < 365)]
ann = pd.DataFrame({"rain": df.rain.groupby(df.index.year).sum(), "temp": df.temp.groupby(df.index.year).mean()})
d = json.load(open(f"{site}/data.json"))
assert d["annual"]["years"] == ann.index.tolist()
old = pd.DataFrame({"rain": d["annual"]["rain"], "temp": d["annual"]["temp"]}, index=d["annual"]["years"])
print("change against the previous series (new - old), mean by period:")
for a0, a1 in [(1940, 1979), (1980, 1999), (2000, 2016), (2017, 2025)]:
    dd = (ann.loc[a0:a1] - old.loc[a0:a1]).mean()
    print(f"  {a0}-{a1}: rain {dd.rain:+.0f} mm, temp {dd.temp:+.2f} C")
r, t = ann.rain, ann.temp
rank = lambda s, y: int(s.rank(ascending=False).loc[y])
print("\nrain mean 1940-2025", round(r.mean()), "| since 2005", round(r.loc[2005:].mean()), "| 2018-2025", round(r.loc[2018:].mean()))
print("wettest 6:", r.nlargest(6).round().astype(int).to_dict())
print("rank of 1969-1972 (1 = wettest of 86):", {y: rank(r, y) for y in range(1969, 1973)})
print("rain pct 1982-84:", r.rank(pct=True).loc[1982:1984].round(2).tolist(), "| 2005-2025 years above the mean:", int((r.loc[2005:] > r.mean()).sum()), "of 21")
print("\ntemp mean 1940-2025", round(t.mean(), 2), "| 1970s", round(t.loc[1970:1979].mean(), 2), "| 2020-2025", round(t.loc[2020:2025].mean(), 2))
print("1969-72 mean", round(t.loc[1969:1972].mean(), 2), "| 1982-84 mean", round(t.loc[1982:1984].mean(), 2))
print("warmest 8:", t.nlargest(8).round(2).to_dict())
if dry: sys.exit()
d["annual"]["rain"] = [int(round(v)) for v in r.values]
d["annual"]["temp"] = [round(float(v), 2) for v in t.values]
json.dump(d, open(f"{site}/data.json", "w"), separators=(",", ":"))
print("written")
