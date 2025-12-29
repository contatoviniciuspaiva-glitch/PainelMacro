from bcb import sgs
import pandas as pd

def check():
    print("--- Fetching 13521 (Meta) ---")
    df = sgs.get([13521], start='2024-01-01')
    print(df.tail())

    print("\n--- Fetching 13522 (IPCA 12m) ---")
    df2 = sgs.get([13522], start='2024-01-01')
    print(df2.tail())

if __name__ == "__main__":
    check()
