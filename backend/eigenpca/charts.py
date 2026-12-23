"""Matplotlib charts in the Group 5 navy / mint / amber style."""
from __future__ import annotations

from matplotlib.figure import Figure
import numpy as np

from .pca import PCAResult

NAVY = "#0c2333"
PANEL = "#12334a"
MINT = "#80e5ca"
AMBER = "#ffca80"
TEXT = "#f2f6f5"
GRID = "#385569"


def _style(fig, ax, title: str, xlabel: str, ylabel: str):
    fig.patch.set_facecolor(NAVY)
    ax.set_facecolor(PANEL)
    ax.set_title(title, color=TEXT, fontsize=13, pad=12)
    ax.set_xlabel(xlabel, color=TEXT)
    ax.set_ylabel(ylabel, color=TEXT)
    ax.tick_params(colors=TEXT)
    for spine in ax.spines.values():
        spine.set_color(GRID)
    ax.grid(True, color=GRID, alpha=0.55, linewidth=0.7)
    return fig


def projection_chart(result: PCAResult, feature_names: list[str] | None = None):
    """Original vs reconstructed points.  Only meaningful as an original-feature
    plot when d == 2; otherwise this is a PC1-PC2 score plot."""
    names = feature_names or [f"Feature {i + 1}" for i in range(result.d)]
    fig = Figure(figsize=(7.2, 5.4))
    ax = fig.subplots()
    if result.d == 2:
        original = result.data
        rebuilt = result.reconstruction
        # Principal axis line through the mean in original units.  With
        # standardization the direction must be mapped back by the scales.
        direction = result.components[:, 0] * result.scale
        direction = direction / np.linalg.norm(direction)
        span = max(np.ptp(original[:, 0]), np.ptp(original[:, 1]), 1.0)
        ends = np.array([result.mean - direction * span, result.mean + direction * span])
        ax.plot(ends[:, 0], ends[:, 1], color=MINT, linewidth=2.5, label="PC1 axis")
        for point, rebuilt_point in zip(original, rebuilt):
            ax.plot(
                [point[0], rebuilt_point[0]],
                [point[1], rebuilt_point[1]],
                color=AMBER,
                linestyle="--",
                linewidth=1.2,
                alpha=0.9,
            )
        ax.scatter(original[:, 0], original[:, 1], s=85, color=AMBER, label="Original", zorder=5)
        ax.scatter(
            rebuilt[:, 0], rebuilt[:, 1], s=130, facecolors="none", edgecolors=MINT,
            linewidths=2.2, label=f"Reconstructed (k={result.k})", zorder=6,
        )
        for i, point in enumerate(original, start=1):
            ax.annotate(str(i), point, color=TEXT, fontsize=9, xytext=(5, 5), textcoords="offset points")
        ax.set_aspect("equal", adjustable="datalim")
        _style(fig, ax, "Original points and PCA reconstruction", names[0], names[1])
    elif result.d == 1:
        scores = (result.transformed_input @ result.components)[:, 0]
        ax.scatter(scores, np.zeros_like(scores), s=85, color=AMBER, label="Observations")
        ax.axhline(0, color=MINT, linewidth=1.4)
        _style(fig, ax, "Single-feature PC1 scores", "PC1 score", "")
    else:
        all_scores = result.transformed_input @ result.components
        ax.scatter(all_scores[:, 0], all_scores[:, 1], s=85, color=AMBER, label="Observations")
        for i, point in enumerate(all_scores[:, :2], start=1):
            ax.annotate(str(i), point, color=TEXT, fontsize=9, xytext=(5, 5), textcoords="offset points")
        ax.axhline(0, color=MINT, linewidth=1.4)
        ax.axvline(0, color=MINT, linewidth=1.4)
        ax.set_aspect("equal", adjustable="datalim")
        _style(
            fig, ax,
            "PC1-PC2 score plot (not original features)",
            f"PC1 score ({result.shares[0] * 100:.1f}% variance)",
            f"PC2 score ({result.shares[1] * 100:.1f}% variance)" if result.d > 1 else "PC2",
        )
    legend = ax.legend(facecolor=PANEL, edgecolor=GRID, labelcolor=TEXT)
    fig.tight_layout()
    return fig


def scree_chart(result: PCAResult):
    fig = Figure(figsize=(7.2, 4.6))
    ax = fig.subplots()
    x = np.arange(1, result.d + 1)
    colors = [MINT if i < result.k else GRID for i in range(result.d)]
    ax.bar(x, result.eigenvalues, color=colors, edgecolor=TEXT, linewidth=0.6)
    ax.plot(x, result.eigenvalues, color=AMBER, marker="o", linewidth=2)
    ax.set_xticks(x)
    _style(fig, ax, "Scree plot: variance carried by each component", "Principal component", "Eigenvalue (variance)")
    fig.tight_layout()
    return fig


def cumulative_chart(result: PCAResult):
    fig = Figure(figsize=(7.2, 4.6))
    ax = fig.subplots()
    x = np.arange(1, result.d + 1)
    ax.plot(x, result.cumulative * 100, color=MINT, marker="o", linewidth=2.5)
    ax.fill_between(x, result.cumulative * 100, color=MINT, alpha=0.18)
    ax.axhline(result.target * 100, color=AMBER, linestyle="--", label=f"Target {result.target * 100:.0f}%")
    ax.axvline(result.k, color=AMBER, linestyle=":", label=f"Selected k = {result.k}")
    ax.set_xticks(x)
    ax.set_ylim(0, 105)
    _style(fig, ax, "Cumulative explained variance", "Components retained (k)", "Cumulative variance (%)")
    ax.legend(facecolor=PANEL, edgecolor=GRID, labelcolor=TEXT)
    fig.tight_layout()
    return fig
