"""
Verification script for database state.
"""
import os
import sys
sys.path.insert(0, "Backend")

from config.database import engine
from sqlalchemy import text

SERIES_TO_CHECK = [
    1635, 1637, 1640, 1642, 1643, 1636, 1641, 1639, 1638,
    16122, 11427, 27839, 4466, 28750,
    4144, 5793, 13762, 4513, 22886, 22887, 22885, 23080, 
    22865, 22800, 22838, 22701, 23079, 24379,
    22707, 22719, 22863,
    22708, 22720, 22709, 22721,
    3546
]

print("=== CHECKING DATABASE STATE ===")
print(f"Checking {len(SERIES_TO_CHECK)} series...\n")

missing_count = 0
present_count = 0

with engine.connect() as conn:
    for code in SERIES_TO_CHECK:
        query = text("""
            SELECT series_code, 
                   COUNT(*) as rows,
                   SUM(CASE WHEN yoy IS NOT NULL THEN 1 ELSE 0 END) as has_yoy,
                   SUM(CASE WHEN mom IS NOT NULL THEN 1 ELSE 0 END) as has_mom,
                   SUM(CASE WHEN acum_12m IS NOT NULL THEN 1 ELSE 0 END) as has_acum12m,
                   SUM(CASE WHEN three_month_annualized IS NOT NULL THEN 1 ELSE 0 END) as has_3m_ann,
                   SUM(CASE WHEN six_month_annualized IS NOT NULL THEN 1 ELSE 0 END) as has_6m_ann
            FROM economic_data 
            WHERE series_code = :code
            GROUP BY series_code
        """)
        result = conn.execute(query, {"code": code}).fetchone()
        
        if result is None:
            print(f"[MISSING] Code {code}: NO DATA IN DB")
            missing_count += 1
        else:
            rows, yoy, mom, acum, ann3, ann6 = result[1], result[2], result[3], result[4], result[5], result[6]
            status = "OK" if (yoy > 0 or mom > 0) else "EMPTY CALCS"
            if status == "EMPTY CALCS":
                print(f"[EMPTY]   Code {code}: {rows} rows, YoY={yoy}, MoM={mom}, Acum12M={acum}")
                missing_count += 1
            else:
                print(f"[OK]      Code {code}: {rows} rows, YoY={yoy}, MoM={mom}")
                present_count += 1

print(f"\n=== SUMMARY ===")
print(f"Present with calcs: {present_count}")
print(f"Missing/Empty: {missing_count}")
