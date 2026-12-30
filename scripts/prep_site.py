"""Bundle the explorer's data into site/data.json (columnar, integer-scaled to stay small)."""
import json
import re
import sys
from pathlib import Path
import numpy as np
import pandas as pd

OUT, SITE = Path(sys.argv[1]), Path(sys.argv[2])
SITE.mkdir(exist_ok=True)
T0 = pd.Timestamp("2000-01-01")


def minutes(t):
    return ((t - T0).dt.total_seconds() // 60).astype(int).tolist()


def cat(df, tcol, lat, lon, dep, mag):
    df = df.dropna(subset=[lat, lon, dep, mag]).sort_values(tcol)
    return {
        "t": minutes(df[tcol]),
        "lat": (df[lat] * 1e4).round().astype(int).tolist(),
        "lon": (df[lon] * 1e4).round().astype(int).tolist(),
        "dep": (df[dep] * 100).round().astype(int).tolist(),
        "mag": np.floor(df[mag] * 100 + 1e-6).astype(int).tolist(),
    }



KX, KY = 84.2, 111.2  # km per degree of longitude and latitude at 40.82 N
RITE = (40.8213, 14.1212)


def rdp(pts, eps):
    """Douglas-Peucker line simplification."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    ab = b - a
    n = np.hypot(*ab) or 1e-9
    d = np.abs(ab[0] * (pts[:, 1] - a[1]) - ab[1] * (pts[:, 0] - a[0])) / n
    i = int(np.argmax(d))
    if d[i] > eps:
        return np.vstack([rdp(pts[: i + 1], eps)[:-1], rdp(pts[i:], eps)])
    return np.vstack([a, b])


def coast_lines():
    """OpenStreetMap coastline (data/coast/coast.json) in km east and north of Pozzuoli harbour, x100."""
    src = Path(sys.argv[3]) / "coast" / "coast.json" if len(sys.argv) > 3 else None
    if not src or not src.exists():
        return []
    out = []
    for e in json.loads(src.read_text())["elements"]:
        g = e.get("geometry") or []
        pts = np.array([[(q["lon"] - RITE[1]) * KX, (q["lat"] - RITE[0]) * KY] for q in g])
        if len(pts) < 2:
            continue
        pts = rdp(pts, 0.012)
        out.append((pts * 100).round().astype(int).ravel().tolist())
    return out


def zones_info():
    """Sectors around Pozzuoli harbour from scripts/clusters.py (k-means on the strong quakes)."""
    z = json.loads((OUT / "zones.json").read_text())
    return {"bounds": [round(b, 1) for b in z["bounds"]], "centreAz": [round(a) for a in z["caz"]],
            "names": ["North-east", "East", "West"],
            "long": ["under Solfatara and Pisciarelli", "along the coast towards Bagnoli", "under the bay and Monte Nuovo"]}

tan = pd.read_csv(OUT / "tan_events.csv", parse_dates=["time"])
tan = tan[tan.ML > -9]
ingv = pd.read_csv(OUT / "ingv.csv", parse_dates=["time"])
ingv = ingv[ingv.time >= "2018-01-01"]

wx = pd.read_csv(OUT / "weather_full.csv", parse_dates=["date"]).set_index("date")


def recharge(rain, et0, cap=100.0):
    s, out = cap / 2, np.zeros(len(rain))
    for i, (p, e) in enumerate(zip(rain, et0)):
        s = max(s + p - e, 0.0)
        if s > cap:
            out[i], s = s - cap, cap
    return out


wx["recharge"] = recharge(wx.rain.values, wx.et0.values)
w = wx.loc["2000-01-01":]
ann = pd.read_csv(OUT / "annual_rain.csv", index_col=0).iloc[:, 0]

# test results parsed from the run logs
tests = []
for f in ["weather_test_cf.txt", "weather_test_tan_1000.txt", "zone_weather_0.txt", "zone_weather_1.txt", "zone_weather_2.txt", "weather_test_ctrl.txt", "weather_test_sens.txt"]:
    p = OUT / f
    if not p.exists():
        continue
    name = None
    for line in p.read_text().splitlines():
        m = re.match(r"=== (.+?): (\S+) to (\S+), (\d+) days, (\d+) events, (.+?), knots every (\d+) d, seasonal terms (\w+), active days (\d+) ===", line)
        if m:
            name = {"name": m.group(1), "span": f"{m.group(2)} to {m.group(3)}", "days": int(m.group(4)),
                    "events": int(m.group(5)), "model": m.group(6), "knots": int(m.group(7)),
                    "seasonal": m.group(8) == "True", "sens": f == "weather_test_sens.txt"}
            continue
        m = re.match(r"\s+block (\w+)\s*: deviance gain\s+(-?[\d.]+)\s+null median\s+(-?[\d.]+)\s+null 95%\s+(-?[\d.]+)\s+permutation p = ([\d.]+)", line)
        if m and name:
            tests.append({**name, "block": m.group(1), "gain": float(m.group(2)), "null95": float(m.group(4)), "p": float(m.group(5))})
        m = re.match(r"\s+seasonality: deviance gain (-?[\d.]+), null 95% (-?[\d.]+), p = ([\d.]+); fitted peak (.+?), trough.*rate ratio ([\d.]+)", line)
        if m and name:
            # a yearly peak more than 100 times the trough is a fit that went astray, not a season: flag the whole run
            if float(m.group(5)) > 100:
                name = {**name, "unstable": True}
            tests.append({**name, "block": "season", "gain": float(m.group(1)), "null95": float(m.group(2)), "p": float(m.group(3)), "peak": m.group(4)})

NAMES = {
    "Campi Flegrei, STH catalogue, any event": "STH station, days with any quake",
    "Campi Flegrei, INGV catalogue, Md>=1.0 counts": "INGV, quakes of Md 1.0 or more per day",
    "Campi Flegrei, INGV catalogue, Md>=1.0 any event": "INGV, days with a quake of Md 1.0 or more",
    "CF machine-learning catalogue (Tan et al. 2025), ML>=0 counts": "ML catalogue, quakes of ML 0 or more per day",
    "CF ML catalogue, ML>=1.0 counts": "ML catalogue, quakes of ML 1.0 or more per day",
    "CF ML catalogue, shallow < 1.5 km, ML>=0": "ML catalogue, quakes shallower than 1.5 km",
    "CF ML catalogue, middle 1.5-2.5 km, ML>=0": "ML catalogue, quakes 1.5 to 2.5 km deep",
    "CF ML catalogue, deep >= 2.5 km, ML>=0": "ML catalogue, quakes 2.5 km deep or more",
    "CF ML catalogue, any ML>=2.5 event": "ML catalogue, days with a quake of ML 2.5 or more",
    "Vesuvius control, OVO catalogue, any event": "Vesuvius (control), days with any quake",
    "CF INGV Md>=1.0 counts, knots every 90 d": "INGV Md 1.0 or more, trend allowed to bend every 90 days",
    "CF INGV Md>=1.0 counts, knots every 365 d": "INGV Md 1.0 or more, trend allowed to bend once a year",
    "CF INGV Md>=1.5 counts": "INGV, quakes of Md 1.5 or more per day",
    "CF INGV Md>=2.5 any event": "INGV, days with a quake of Md 2.5 or more",
    "CF STH any event, no seasonal terms": "STH station, days with any quake, no seasonal terms",
    "Detailed catalogue, zone 0 north-east (Solfatara, Pisciarelli), ML>=0 counts": "Detailed catalogue, north-east zone only (300 random years)",
    "Detailed catalogue, zone 1 east (Bagnoli coast), ML>=0 counts": "Detailed catalogue, east zone only (300 random years)",
    "Detailed catalogue, zone 2 west and south-west (Monte Nuovo, the bay), ML>=0 counts": "Detailed catalogue, west zone only (300 random years)",
}
for t in tests:
    t["name"] = NAMES.get(t["name"], t["name"]).replace("ML catalogue", "Detailed catalogue")
# the INGV Md>=2.5 binary run did not converge (gains in the thousands); leave it out
tests = [t for t in tests if not t["name"].startswith("INGV, days with a quake of Md 2.5")]

data = {
    "t0": "2000-01-01",
    "catalogues": {
        "tan": {"label": "Tan et al. 2025 machine-learning catalogue", "short": "ML catalogue, Jan 2022 to Mar 2025",
                "magType": "ML", "start": "2022-01-21", "end": "2025-03-20", **cat(tan, "time", "LAT", "LON", "DEPTH", "ML")},
        "ingv": {"label": "INGV catalogue", "short": "INGV, 2018 to Dec 2026", "magType": "Md",
                 "start": "2018-01-01", "end": "2026-12-25", **cat(ingv, "time", "lat", "lon", "depth", "md")},
    },
    "weather": {
        "start": str(w.index[0].date()),
        "rain": (w.rain * 10).round().astype(int).tolist(),
        "tanom": (w.tanom * 100).round().astype(int).tolist(),
        "recharge": (w.recharge * 10).round().astype(int).tolist(),
    },
    "annual": {"years": ann.index.astype(int).tolist(), "rain": ann.round().astype(int).tolist()},
    "tests": tests,
    "places": [
        {"name": "Pozzuoli harbour", "lat": 40.8213, "lon": 14.1212},
        {"name": "Solfatara", "lat": 40.8269, "lon": 14.1394},
        {"name": "Pisciarelli", "lat": 40.8297, "lon": 14.1469},
        {"name": "Bagnoli", "lat": 40.8075, "lon": 14.1700},
        {"name": "Monte Nuovo", "lat": 40.8369, "lon": 14.0877},
    ],
    "coast": coast_lines(),
    "zones": zones_info(),
}
(SITE / "data.json").write_text(json.dumps(data, separators=(",", ":")))
print("events tan", len(data["catalogues"]["tan"]["t"]), "ingv", len(data["catalogues"]["ingv"]["t"]),
      "days", len(data["weather"]["rain"]), "tests", len(tests), "size MB", round((SITE / "data.json").stat().st_size / 1e6, 2))
