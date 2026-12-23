import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Settings:
    project_name: str = "EigenLab AI"
    subtitle: str = "Interactive Eigenvalue, Eigenvector and PCA Laboratory"
    group: int = 5
    group_leader: str = "Faizul Hasnain"
    course: str = "Linear Algebra"
    program: str = "BS Computer Science — Artificial Intelligence"
    cors_origins: tuple[str, ...] = (
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:4173", "http://127.0.0.1:4173",
    )

settings = Settings()


# Phase 17 configurable limits (environment overridable).
SYMBOLIC_MAX_SIZE = int(os.environ.get("EIGENLAB_SYMBOLIC_MAX_SIZE", "4"))
MAX_INPUT_CHARS = int(os.environ.get("EIGENLAB_MAX_INPUT_CHARS", "200000"))
COMPUTE_TIMEOUT_SECONDS = float(os.environ.get("EIGENLAB_COMPUTE_TIMEOUT_SECONDS", "30"))
MAX_MATRIX_TEXT_CHARS = int(os.environ.get("EIGENLAB_MAX_MATRIX_TEXT_CHARS", "2000000"))
MAX_MATRIX_ORDER = int(os.environ.get("EIGENLAB_MAX_MATRIX_ORDER", "512"))
MAX_EIGENVECTOR_ORDER = int(os.environ.get("EIGENLAB_MAX_EIGENVECTOR_ORDER", "256"))
MAX_INTERACTIVE_CALCULATIONS = int(os.environ.get("EIGENLAB_MAX_INTERACTIVE_CALCULATIONS", "2"))
