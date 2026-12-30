"""Weather test per ring zone. Usage: python zone_weather.py out NPERM ZONE"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pandas as pd
zone = sys.argv[3]
sys.argv = sys.argv[:3]
import weather_test as wt
dd = pd.read_csv(wt.OUT / 'tan_zone_daily.csv', index_col=0, parse_dates=True)
names = {'0': 'north-east (Solfatara, Pisciarelli)', '1': 'east (Bagnoli coast)', '2': 'west and south-west (Monte Nuovo, the bay)'}
wt.run(f'Detailed catalogue, zone {zone} {names[zone]}, ML>=0 counts', dd[zone], '2022-01-21', '2025-03-20', list(range(1950, 2019)))
