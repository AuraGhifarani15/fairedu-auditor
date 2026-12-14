import joblib
import json
import pandas as pd
from pathlib import Path

ARTIFACTS = Path(__file__).resolve().parent / "artifacts"

# Load model
baseline = joblib.load(
    ARTIFACTS / "baseline_model.joblib"
)

active = joblib.load(
    ARTIFACTS / "active_model.joblib"
)

# Load audit metrics
with open(ARTIFACTS / "audit_metrics.json") as f:
    audit = json.load(f)

print("SUCCESS: Model berhasil dimuat!")
print("Selected Model:", audit["selected_model"])
print("Ethics Status:", audit["ethics_status"])
print("Operating Mode:", audit["operating_mode"])

# Data sintetis untuk pengujian
student = {
    "Admission grade": 130.0,
    "Previous qualification (grade)": 125.0,
    "Age at enrollment": 20,
    "Curricular units 1st sem (enrolled)": 6,
    "Curricular units 1st sem (approved)": 2,
    "Curricular units 1st sem (grade)": 10.0,
    "Tuition fees up to date": 0,
    "Debtor": 1,
    "Scholarship holder": 0,
    "Daytime/evening attendance": 1
}

input_df = pd.DataFrame(
    [student],
    columns=audit["features"]
)

assert list(active.feature_name_) == audit["features"]
assert list(baseline.feature_name_) == audit["features"]

baseline_risk = baseline.predict_proba(input_df)[0, 1]
active_risk = active.predict_proba(input_df)[0, 1]

print("\n=== HASIL PREDIKSI ===")
print(f"Baseline Risk: {baseline_risk:.2%}")
print(f"Active Model Risk: {active_risk:.2%}")

print("\nSUCCESS: Integrasi model berhasil!")