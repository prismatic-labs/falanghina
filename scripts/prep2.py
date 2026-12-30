import json, sys
from pathlib import Path
import numpy as np, pandas as pd
D, OUT = Path(sys.argv[1]), Path(sys.argv[2])
w = pd.DataFrame(json.load(open(D / "weather.json"))["daily"])
w["date"] = pd.to_datetime(w["time"]); w = w.set_index("date")
w = w.rename(columns={"precipitation_sum": "rain", "temperature_2m_mean": "tmean", "et0_fao_evapotranspiration": "et0"})[["rain", "tmean", "et0"]]
# calendar-day temperature climatology, 1991-2020, three annual harmonics
ref = w.loc["1991":"2020"]
def H(idx):
    a = 2 * np.pi * idx.dayofyear.values / 365.25
    return np.column_stack([np.ones(len(idx))] + [f(k * a) for k in (1, 2, 3) for f in (np.sin, np.cos)])
beta = np.linalg.lstsq(H(ref.index), ref.tmean.values, rcond=None)[0]
w["tclim"] = H(w.index) @ beta
w["tanom"] = w.tmean - w.tclim
w.to_csv(OUT / "weather_full.csv")
def station(fname, start="2000-01-01", end="2021-12-31"):
    rows = []
    for line in (D / fname).read_text().splitlines():
        p = line.split()
        if len(p) >= 4 and p[0].isdigit() and len(p[0]) == 4 and ":" in p[3]:
            rows.append(pd.Timestamp(int(p[0]), int(p[1]), int(p[2])))
    s = pd.Series(1, index=pd.DatetimeIndex(rows)).groupby(level=0).sum()
    days = pd.date_range(start, end)
    return pd.DataFrame({"n": s.reindex(days).fillna(0).astype(int)}).rename_axis("date"), len(rows)
sth, n1 = station("ov/ct_fle_2000_2021.bin"); sth.to_csv(OUT / "sth_daily_all.csv")
ves, n2 = station("ov/ct_ovo_1972_2021.bin", "1972-01-01"); ves.to_csv(OUT / "vesuvius_daily.csv")
print("STH events", n1, "Vesuvius events", n2)
print("STH 2005-2021 by year:", sth.loc["2005":].groupby(sth.loc["2005":].index.year).n.sum().to_dict())
print("Vesuvius 2005-2021 by year:", ves.loc["2005":].groupby(ves.loc["2005":].index.year).n.sum().to_dict())
print("temp anomaly sd", w.tanom.std().round(2), "annual mean rain 1950-2025", w.rain.loc[:"2025"].resample("YS").sum().mean().round())
