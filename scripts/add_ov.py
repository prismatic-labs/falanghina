"""Add the Osservatorio Vesuviano's own catalogue (Md) for 2022 and 2023 to site/data.json as DATA.ov.
From 2024 the INGV event service already carries the Observatory's Md; before 2024 it carries other magnitudes,
so the diamonds for 2022 and 2023 come from this catalogue to keep one magnitude scale throughout.
Usage: python add_ov.py <gossip_all.parquet> <site/data.json>"""
import json
import sys
import numpy as np
import pandas as pd

src, out = sys.argv[1], sys.argv[2]
g = pd.read_parquet(src, columns=["time", "md", "lat", "lon", "depth_km"])
g["time"] = g["time"].dt.tz_convert(None)
g = g[(g.time >= "2022-01-01") & (g.time < "2024-01-01") & (g.md >= 2.5)].dropna().sort_values("time")
T0 = pd.Timestamp("2000-01-01")
data = json.load(open(out))
data["ov"] = {
    "label": "Osservatorio Vesuviano catalogue", "magType": "Md", "start": "2022-01-01", "end": "2023-12-31",
    "t": ((g.time - T0).dt.total_seconds() // 60).astype(int).tolist(),
    "lat": (g.lat * 1e4).round().astype(int).tolist(), "lon": (g.lon * 1e4).round().astype(int).tolist(),
    "dep": (g.depth_km * 100).round().astype(int).tolist(), "mag": np.floor(g.md * 100 + 1e-6).astype(int).tolist(),
}
json.dump(data, open(out, "w"), separators=(",", ":"))
print("ov events:", len(g), "| Md>=3:", int((g.md >= 3).sum()), "| Md>=4:", int((g.md >= 4).sum()))
