from pydantic import BaseModel, Field

class MatrixRequest(BaseModel):
    text: str = Field(..., description="Rows separated by newlines; values by commas/spaces. Fractions allowed.")
    mode: str = Field("educational", description="educational or performance")
    precision: int = Field(6, ge=1, le=12)
    sparse_k: int | None = Field(None, ge=1, description="Requested eigenvalue subset for large sparse matrices")

class PCARequest(MatrixRequest):
    k: int | None = None
    target_percent: float = 90
    standardize: bool = False
    feature_names: list[str] | None = None
    units: str = ""
    missing_strategy: str = "reject"  # reject | drop_rows | mean_impute
    selected_features: list[int] | None = None
    labels: list[str] | None = None

class TransformRequest(BaseModel):
    matrix_text: str
    vector_text: str = "1, 0.5"

class MatrixToolsRequest(MatrixRequest):
    power: int = Field(2, ge=-20, le=20)
