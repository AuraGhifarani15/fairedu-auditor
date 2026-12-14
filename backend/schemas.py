
from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    model_validator
)

from typing import Literal


class AssessmentRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    case_code: str = Field(
        min_length=1,
        max_length=40,
        pattern=r"^[A-Za-z0-9_-]+$"
    )

    admission_grade: float = Field(
        ge=0, le=200
    )

    previous_grade: float = Field(
        ge=0, le=200
    )

    age: int = Field(
        ge=15, le=100
    )

    enrolled: int = Field(
        ge=0, le=50
    )

    approved: int = Field(
        ge=0, le=50
    )

    semester_grade: float = Field(
        ge=0, le=20
    )

    tuition_paid: Literal[0, 1]

    debtor: Literal[0, 1]

    scholarship: Literal[0, 1]

    attendance: Literal[0, 1]


    @model_validator(mode="after")
    def validate_curricular_units(self):

        if self.approved > self.enrolled:
            raise ValueError(
                "Jumlah mata kuliah lulus tidak boleh "
                "melebihi jumlah mata kuliah yang diambil."
            )

        return self


class DecisionRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    decision: Literal[
        "PERLU_PENDAMPINGAN",
        "PERLU_EVALUASI_LANJUT",
        "TIDAK_PERLU_PENDAMPINGAN"
    ]

    note: str = Field(
        min_length=1,
        max_length=1000
    )
