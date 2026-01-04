
from bcb import sgs
import sys

try:
    print("Fetching 13522...")
    df = sgs.get([13522], start='2020-01-01')
    print("Done.")
    print(df.head())
except Exception as e:
    print(f"Error: {e}")
