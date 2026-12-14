
import json

from contextlib import asynccontextmanager

from fastapi import (
    FastAPI,
    Depends,
    HTTPException
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import (
    Base,
    engine,
    get_db
)

from .models import (
    Assessment,
    AuditLog
)

from .schemas import (
    AssessmentRequest,
    DecisionRequest
)

from .ai_service import (
    load_artifacts,
    predict_student,
    get_audit,
    get_samples
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    Base.metadata.create_all(
        bind=engine
    )

    load_artifacts()

    yield


app = FastAPI(
    title="FairEdu Auditor API",
    description=(
        "API audit dan mitigasi bias algoritma "
        "berbasis prinsip etika Islam."
    ),
    version="1.0.0",
    lifespan=lifespan
)


def add_log(
    db,
    action,
    description,
    case_code=None
):

    log = AuditLog(
        action=action,
        description=description,
        case_code=case_code
    )

    db.add(log)


def serialize_assessment(row):

    return {
        "case_code": row.case_code,

        "features":
            json.loads(row.features),

        "baseline_risk":
            row.baseline_risk,

        "active_risk":
            row.active_risk,

        "prediction":
            row.prediction,

        "selected_model":
            row.selected_model,

        "explanation":
            json.loads(row.explanation),

        "ethics_status":
            row.ethics_status,

        "operating_mode":
            row.operating_mode,

        "human_review_required":
            row.human_review_required,

        "automatic_recommendation": None,

        "human_decision":
            row.human_decision,

        "decision_note":
            row.decision_note,

        "created_at":
            row.created_at.isoformat(),

        "updated_at":
            row.updated_at.isoformat()
    }


@app.get("/health")
def health():

    audit = get_audit()

    return {
        "status": "healthy",
        "service": "FairEdu Auditor",
        "selected_model":
            audit["selected_model"],
        "operating_mode":
            audit["operating_mode"]
    }


@app.post("/api/v1/assess", status_code=201)
def assess(
    data: AssessmentRequest,
    db: Session = Depends(get_db)
):

    existing = db.query(Assessment).filter(
        Assessment.case_code == data.case_code
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Kode kasus sudah digunakan."
        )

    try:
        result = predict_student(data)

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Proses prediksi AI gagal."
        )

    row = Assessment(
        case_code=result["case_code"],

        features=json.dumps(
            result["features"]
        ),

        baseline_risk=result["baseline_risk"],

        active_risk=result["active_risk"],

        prediction=result["prediction"],

        selected_model=result["selected_model"],

        explanation=json.dumps(
            result["explanation"]
        ),

        ethics_status=result["ethics_status"],

        operating_mode=result["operating_mode"],

        human_review_required=True
    )

    db.add(row)

    add_log(
        db,
        action="ASSESSMENT_CREATED",
        description=(
            "Analisis risiko mahasiswa dibuat."
        ),
        case_code=data.case_code
    )

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Kode kasus sudah digunakan."
        )

    db.refresh(row)

    return serialize_assessment(row)


@app.get("/api/v1/assessments")
def assessments(
    db: Session = Depends(get_db)
):

    rows = db.query(Assessment).order_by(
        Assessment.id.desc()
    ).all()

    return [
        serialize_assessment(row)
        for row in rows
    ]


@app.patch(
    "/api/v1/assessments/{case_code}/decision"
)
def update_decision(
    case_code: str,
    data: DecisionRequest,
    db: Session = Depends(get_db)
):

    row = db.query(Assessment).filter(
        Assessment.case_code == case_code
    ).first()

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Kasus tidak ditemukan."
        )

    old_decision = row.human_decision

    row.human_decision = data.decision

    row.decision_note = data.note

    add_log(
        db,
        action="HUMAN_DECISION_UPDATED",
        description=(
            f"Keputusan berubah dari "
            f"{old_decision} menjadi "
            f"{data.decision}."
        ),
        case_code=case_code
    )

    db.commit()

    db.refresh(row)

    return serialize_assessment(row)


@app.get("/api/v1/audit/summary")
def audit_summary():

    return get_audit()


@app.get("/api/v1/audit/compare")
def audit_compare():

    return get_samples()


@app.post("/api/v1/audit/evaluate")
def audit_evaluate(
    db: Session = Depends(get_db)
):

    audit = get_audit()

    add_log(
        db,
        action="AUDIT_REVIEWED",
        description=(
            "Hasil evaluasi fairness tersimpan ditinjau."
        )
    )

    db.commit()

    return {
        "evaluation_type": "stored_audit",
        "message": (
            "Menampilkan evaluasi yang telah dihitung "
            "sebelumnya, bukan menghitung ulang dataset."
        ),
        "selected_model":
            audit["selected_model"],
        "ethics_status":
            audit["ethics_status"],
        "operating_mode":
            audit["operating_mode"],
        "models":
            audit["models"]
    }


@app.get("/api/v1/audit/logs")
def audit_logs(
    db: Session = Depends(get_db)
):

    rows = db.query(AuditLog).order_by(
        AuditLog.id.desc()
    ).all()

    return [
        {
            "id": row.id,
            "action": row.action,
            "case_code": row.case_code,
            "description": row.description,
            "created_at":
                row.created_at.isoformat()
        }
        for row in rows
    ]
