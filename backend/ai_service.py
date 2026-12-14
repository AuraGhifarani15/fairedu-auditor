
import json
import joblib
import pandas as pd
import numpy as np
import shap

from pathlib import Path
from functools import lru_cache

BASE_DIR = Path(__file__).resolve().parent.parent

ARTIFACTS = BASE_DIR / "artifacts"


@lru_cache(maxsize=1)
def load_artifacts():

    baseline = joblib.load(
        ARTIFACTS / "baseline_model.joblib"
    )

    active = joblib.load(
        ARTIFACTS / "active_model.joblib"
    )

    with open(
        ARTIFACTS / "audit_metrics.json",
        encoding="utf-8"
    ) as f:
        audit = json.load(f)

    with open(
        ARTIFACTS / "comparison_samples.json",
        encoding="utf-8"
    ) as f:
        samples = json.load(f)

    expected = [
        name.replace(" ", "_")
        for name in audit["features"]
    ]

    for model in [baseline, active]:

        actual = [
            name.replace(" ", "_")
            for name in model.feature_name_
        ]

        if actual != expected:
            raise ValueError(
                "Feature schema tidak sesuai."
            )

        if list(model.classes_) != [0, 1]:
            raise ValueError(
                "Target mapping tidak sesuai."
            )

    return baseline, active, audit, samples


@lru_cache(maxsize=1)
def load_explainer():

    _, active, _, _ = load_artifacts()

    return shap.TreeExplainer(active)


def get_audit():

    _, _, audit, _ = load_artifacts()

    return audit


def get_samples():

    _, _, _, samples = load_artifacts()

    return samples


def ethics_allowed(audit):

    name = audit["selected_model"]

    result = audit["models"][name]

    validation = audit["validation"][name]

    return (
        audit["ethics_status"] == "PASS"
        and audit["operating_mode"] == "DECISION_SUPPORT"
        and validation["ethics_gate"]["status"] == "PASS"
        and result["ethics_gate"]["status"] == "PASS"
        and result.get("deterministic") is True
    )


def prepare_features(data):

    return {
        "Admission grade":
            data.admission_grade,

        "Previous qualification (grade)":
            data.previous_grade,

        "Age at enrollment":
            data.age,

        "Curricular units 1st sem (enrolled)":
            data.enrolled,

        "Curricular units 1st sem (approved)":
            data.approved,

        "Curricular units 1st sem (grade)":
            data.semester_grade,

        "Tuition fees up to date":
            data.tuition_paid,

        "Debtor":
            data.debtor,

        "Scholarship holder":
            data.scholarship,

        "Daytime/evening attendance":
            data.attendance
    }


def explain_prediction(input_df):

    explainer = load_explainer()

    values = explainer.shap_values(input_df)

    if isinstance(values, list):
        values = np.asarray(values[1])

    else:
        values = np.asarray(values)

        if values.ndim == 3:
            values = values[:, :, 1]

    if values.shape != input_df.shape:
        raise ValueError(
            "Dimensi SHAP tidak sesuai."
        )

    rows = []

    for feature, value in zip(
        input_df.columns,
        values[0]
    ):

        score = float(value)

        rows.append({
            "feature": feature,
            "shap_value": score,
            "direction": (
                "Meningkatkan risiko"
                if score > 0
                else "Menurunkan risiko"
                if score < 0
                else "Netral"
            )
        })

    rows.sort(
        key=lambda row: abs(row["shap_value"]),
        reverse=True
    )

    return rows[:4]


def predict_student(data):

    baseline, active, audit, _ = load_artifacts()

    features = prepare_features(data)

    input_df = pd.DataFrame(
        [features],
        columns=audit["features"]
    )

    if input_df.isna().any().any():
        raise ValueError(
            "Fitur input tidak lengkap."
        )

    baseline_risk = float(
        baseline.predict_proba(input_df)[0, 1]
    )

    active_risk = float(
        active.predict_proba(input_df)[0, 1]
    )

    prediction = int(
        active.predict(input_df)[0]
    )

    explanation = explain_prediction(
        input_df
    )

    allowed = ethics_allowed(audit)

    return {
        "case_code": data.case_code,

        "features": features,

        "baseline_risk": baseline_risk,

        "active_risk": active_risk,

        "prediction": prediction,

        "selected_model":
            audit["selected_model"],

        "explanation": explanation,

        "ethics_status":
            "PASS" if allowed else "FAIL",

        "operating_mode":
            "DECISION_SUPPORT"
            if allowed
            else "MANUAL_REVIEW_ONLY",

        "automatic_recommendation": None,

        "human_review_required": True,

        "message": (
            "Keputusan akhir tetap pada manusia."
            if allowed
            else "Gerbang etika tidak terpenuhi. "
                 "Rekomendasi otomatis dinonaktifkan."
        )
    }
