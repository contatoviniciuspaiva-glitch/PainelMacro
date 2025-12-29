import pandas as pd
from bcb import sgs
import warnings
warnings.simplefilter(action='ignore', category=FutureWarning)

codes = list(range(28760, 28770))
print(f"Checking codes: {codes}\n")

try:
    for code in codes:
        try:
            val = sgs.get({code: code}, last=1)
            if not val.empty:
                print(f"Code {code}: Last Date={val.index[0].strftime('%Y-%m-%d')}, Value={val[code].iloc[0]}")
            else:
                 print(f"Code {code}: Empty")
        except Exception as e:
            print(f"Code {code}: Error - {e}")

except Exception as e:
    print(e)
