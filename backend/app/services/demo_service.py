"""Phase 8 real-world demonstrations with honest measured results."""
from __future__ import annotations
import time
import numpy as np
from sklearn.datasets import load_digits, load_iris
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from eigenpca import analyze_pca
from app.services.calculation_record import create_record

def vibration_demo(k: int = 1) -> dict:
    result = analyze_pca(np.array([[1, 2], [2, 1], [4, 5], [5, 4]], dtype=float), k=k)
    payload = {
        "dataset": [[1,2],[2,1],[4,5],[5,4]], "mean": result.mean.tolist(),
        "covariance": result.covariance.tolist(), "eigenvalues": result.eigenvalues.tolist(),
        "explained_variance_percent": (result.shares*100).tolist(),
        "reconstruction": result.reconstruction.tolist(), "mse": result.mse,
        "k": result.k, "components": result.components.T.tolist(),
        "scores": result.scores.tolist(), "retained_percent": result.retained_share * 100,
        "stored_values": result.n * result.k + result.d * result.k + result.d,
        "checks": result.checks,
        "note": "Synthetic classroom data; retained variance is not fault-detection accuracy.",
    }
    record = create_record("demo_vibration", {"k": k}, payload, result.checks, [payload["note"]], ["visualization"])
    return {**payload, "calculation_record": record.model_dump()}

def image_demo(channels: list, k: int, mode: str) -> dict:
    """PCA per channel: image rows are observations, columns are features."""
    started = time.perf_counter()
    if mode not in {"grayscale", "rgb"} or len(channels) != (1 if mode == "grayscale" else 3):
        raise ValueError("Supply one grayscale channel or three RGB channels.")
    rows = len(channels[0]) if isinstance(channels[0], list) else 0
    first_row = channels[0][0] if rows else None
    cols = len(first_row) if isinstance(first_row, list) else 0
    if not (2 <= rows <= 256 and 2 <= cols <= 256):
        raise ValueError("Image dimensions must be between 2 and 256 pixels per side.")
    if any(not isinstance(channel, list) or len(channel) != rows or
           any(not isinstance(row, list) or len(row) != cols for row in channel)
           for channel in channels):
        raise ValueError("Image channels must have the same rectangular dimensions.")
    if any(type(pixel) not in {int, float} or not 0 <= pixel <= 255
           for channel in channels for row in channel for pixel in row):
        raise ValueError("Image samples must be finite numbers between 0 and 255.")
    arrays = [np.array(channel, dtype=float) for channel in channels]
    shape = rows, cols
    k = max(1, min(k, min(shape)))
    reconstructed_channels, retained = [], []
    for array in arrays:
        mean = array.mean(axis=0)
        centered = array - mean
        _, singular, vt = np.linalg.svd(centered, full_matrices=False)
        components = vt[:k].T
        scores = centered @ components
        reconstructed = scores @ components.T + mean
        reconstructed_channels.append(np.clip(reconstructed, 0, 255))
        total = float(np.sum(singular**2))
        retained.append(float(np.sum(singular[:k]**2) / total * 100) if total else 100.0)
    original = np.stack(arrays)
    reconstructed = np.stack(reconstructed_channels)
    mse = float(np.mean((original - reconstructed) ** 2))
    # Exact reconstruction has infinite PSNR, represented by JSON null.
    psnr = float(10 * (np.log10(255**2) - np.log10(mse))) if mse > 0 else None
    channel_count = len(arrays)
    original_values = rows * cols * channel_count
    stored_values = channel_count * (rows * k + k * cols + cols)
    payload = {
        "mode": mode, "width": cols, "height": rows, "channels": channel_count, "k": k,
        "pixel_matrix": {"shape": [rows, cols, channel_count], "min": float(original.min()), "max": float(original.max())},
        "original_channels": [a.tolist() for a in arrays],
        "reconstructed_channels": [a.tolist() for a in reconstructed_channels],
        "difference_channels": [np.abs(a-b).tolist() for a, b in zip(arrays, reconstructed_channels)],
        "retained_variance_percent": float(np.mean(retained)),
        "mse": mse, "psnr_db": psnr,
        "reconstruction_time_seconds": time.perf_counter() - started,
        "storage": {"original_values": original_values, "stored_values": stored_values,
                    "estimated_bytes_float32": stored_values * 4,
                    "saving_percent": float((1 - stored_values / original_values) * 100)},
        "processing": ("Grayscale: one channel, rows are observations and columns are features."
                       if mode == "grayscale" else
                       "RGB: PCA is applied independently to R, G and B channels; rows are observations and columns are features in each channel."),
    }
    record = create_record("demo_image", {"mode": mode, "k": k, "shape": list(shape)},
                           {key: value for key, value in payload.items() if not key.endswith("_channels")},
                           {"mse": mse, "psnr_db": psnr}, [payload["processing"]], ["visualization"])
    return {**payload, "calculation_record": record.model_dump()}

def iris_ml_demo() -> dict:
    iris = load_iris()
    X, y = iris.data, iris.target
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.3, random_state=42, stratify=y)
    scaler = StandardScaler().fit(X_train)  # training data only
    train_scaled, test_scaled = scaler.transform(X_train), scaler.transform(X_test)
    pca = PCA(n_components=2, random_state=42).fit(train_scaled)  # training data only
    train_pca, test_pca = pca.transform(train_scaled), pca.transform(test_scaled)

    def classify(train, test):
        started = time.perf_counter()
        model = LogisticRegression(max_iter=1000).fit(train, y_train)
        elapsed = time.perf_counter() - started
        predicted = model.predict(test)
        return {"accuracy": float(accuracy_score(y_test, predicted)),
                "confusion_matrix": confusion_matrix(y_test, predicted).tolist(),
                "training_time_seconds": elapsed}
    before, after = classify(train_scaled, test_scaled), classify(train_pca, test_pca)
    all_scaled = scaler.transform(X)
    all_pca = pca.transform(all_scaled)
    payload = {
        "feature_names": list(iris.feature_names), "target_names": list(iris.target_names),
        "train_size": len(X_train), "test_size": len(X_test), "random_seed": 42,
        "distributions": [{"feature": name, "mean": float(X[:, j].mean()), "sd": float(X[:, j].std(ddof=1)),
                           "min": float(X[:, j].min()), "max": float(X[:, j].max())}
                          for j, name in enumerate(iris.feature_names)],
        "covariance": np.cov(X, rowvar=False).tolist(),
        "explained_variance_percent": (pca.explained_variance_ratio_ * 100).tolist(),
        "scores": all_pca.tolist(), "labels": [str(iris.target_names[t]) for t in y],
        "before_pca": before, "after_pca": after,
        "note": "Actual measured result on this split. PCA does not automatically improve classification accuracy.",
        "leakage_guard": "Scaler and PCA were fitted on training data only; identical split/seed for both classifiers.",
    }
    record = create_record("demo_iris_ml", {"seed": 42},
                           {k: v for k, v in payload.items() if k not in {"scores", "labels"}},
                           {"before_accuracy": before["accuracy"], "after_accuracy": after["accuracy"]},
                           [payload["note"], payload["leakage_guard"]], ["visualization"])
    return {**payload, "calculation_record": record.model_dump()}

def digits_demo(index: int = 0, k: int = 10) -> dict:
    digits = load_digits()
    index = max(0, min(index, len(digits.data) - 1))
    k = max(1, min(k, 64))
    pca = PCA(n_components=64, random_state=42).fit(digits.data)
    sample = digits.data[index]
    scores = pca.transform(sample.reshape(1, -1))[0]
    reconstructed = pca.inverse_transform(
        np.concatenate([scores[:k], np.zeros(64-k)]).reshape(1, -1))[0]
    effects = []
    for kk in [1, 2, 5, 10, 20, 40, 64]:
        rec = pca.inverse_transform(np.concatenate([scores[:kk], np.zeros(64-kk)]).reshape(1, -1))[0]
        effects.append({"k": kk, "mse": float(np.mean((sample-rec)**2)),
                        "retained_variance_percent": float(np.sum(pca.explained_variance_ratio_[:kk])*100)})
    payload = {
        "index": index, "label": int(digits.target[index]), "k": k,
        "original_image": sample.reshape(8, 8).tolist(),
        "pixel_feature_vector": sample.tolist(),
        "principal_component_representation": scores[:k].tolist(),
        "reduced_feature_vector": scores[:k].tolist(),
        "reconstructed_image": np.clip(reconstructed, 0, 16).reshape(8, 8).tolist(),
        "mse": float(np.mean((sample-reconstructed)**2)),
        "retained_variance_percent": float(np.sum(pca.explained_variance_ratio_[:k])*100),
        "component_effects": effects,
        "provenance": "Real scikit-learn handwritten digits dataset (8x8 images, 1797 samples).",
    }
    record = create_record("demo_digits", {"index": index, "k": k},
                           {key: value for key, value in payload.items() if "vector" not in key},
                           {"mse": payload["mse"]}, [payload["provenance"]], ["visualization"])
    return {**payload, "calculation_record": record.model_dump()}
