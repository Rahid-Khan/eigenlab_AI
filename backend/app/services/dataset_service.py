"""Built-in PCA datasets with explicit provenance.

Real datasets: Iris and handwritten digits from scikit-learn's bundled
reference datasets. Everything else is clearly labelled synthetic classroom
data and must not be presented as measured real-world evidence.
"""
from __future__ import annotations
from pathlib import Path

import numpy as np
from sklearn.datasets import load_digits, load_iris

def _text(data) -> str:
    return "\n".join(", ".join(f"{float(x):g}" for x in row) for row in data)

def _synthetic(seed, n, transform, noise=0.15):
    rng = np.random.default_rng(seed)
    base = rng.normal(size=(n, len(transform[0])))
    return base @ np.array(transform, dtype=float).T + rng.normal(scale=noise, size=(n, len(transform)))


def vibration_sample_text() -> str:
    path = Path(__file__).resolve().parents[3] / "datasets" / "vibration-eight.csv"
    return path.read_text(encoding="utf-8").strip()


def builtin_datasets() -> list[dict]:
    iris = load_iris()
    digits = load_digits()
    student = _synthetic(7, 12, [[18, 4, 2], [15, 6, 3], [10, 3, 8], [6, 9, 4]]) + [62, 58, 55, 60]
    customer = _synthetic(11, 14, [[30, 5, 2], [22, 9, 3], [12, 4, 10], [8, 12, 5]]) + [120, 85, 40, 25]
    image = np.array([[210,205,190,160,120,80],[200,215,200,175,130,90],[180,190,220,205,160,110],
                      [150,165,195,225,190,140],[110,130,160,190,215,175],[80,95,120,150,180,205]], dtype=float)
    return [
        {"id": "vibration", "name": "Machine vibration monitoring", "kind": "synthetic",
         "provenance": "Synthetic classroom vibration readings.",
         "feature_names": ["Sensor 1", "Sensor 2"], "units": "mm/s",
         "text": vibration_sample_text(), "labels": []},
        {"id": "iris", "name": "Iris flower classification data", "kind": "real",
         "provenance": "Real reference dataset bundled with scikit-learn (Fisher Iris, 150 flowers).",
         "feature_names": list(iris.feature_names), "units": "cm",
         "text": _text(iris.data), "labels": [str(iris.target_names[t]) for t in iris.target]},
        {"id": "student", "name": "Student performance analysis", "kind": "synthetic",
         "provenance": "Synthetic classroom data generated with a fixed seed; not real student records.",
         "feature_names": ["Mathematics", "Programming", "English", "Attendance %"], "units": "marks/%",
         "text": _text(np.round(student, 1)), "labels": ["synthetic"] * len(student)},
        {"id": "digits", "name": "Handwritten digit features", "kind": "real",
         "provenance": "Real reference dataset bundled with scikit-learn (8x8 digit images, first 40 samples shown for classroom size).",
         "feature_names": [f"pixel_{i+1}" for i in range(64)], "units": "intensity 0-16",
         "text": _text(digits.data[:40]), "labels": [str(t) for t in digits.target[:40]]},
        {"id": "sensor", "name": "Synthetic correlated sensor data", "kind": "synthetic",
         "provenance": "Synthetic correlated sensors generated with a fixed seed.",
         "feature_names": ["Temperature", "Pressure", "Vibration", "Current"], "units": "mixed",
         "text": _text(np.round(_synthetic(3, 16, [[8,2,1],[6,4,2],[3,7,3],[5,3,6]]) + [70, 40, 25, 12], 2)),
         "labels": ["synthetic"] * 16},
        {"id": "image", "name": "Image compression", "kind": "synthetic",
         "provenance": "Synthetic 6x6 grayscale patch for demonstrating compression; not a photograph.",
         "feature_names": [f"column_{i+1}" for i in range(6)], "units": "gray level",
         "text": _text(image), "labels": ["synthetic patch"] * 6},
        {"id": "customer", "name": "Customer behavior analysis", "kind": "synthetic",
         "provenance": "Clearly synthetic customer-like data generated with a fixed seed; no real customers.",
         "feature_names": ["Visits", "Spend", "Support tickets", "Tenure months"], "units": "mixed",
         "text": _text(np.round(np.abs(customer), 1)), "labels": ["synthetic"] * len(customer)},
    ]

def list_datasets() -> list[dict]:
    return builtin_datasets()
