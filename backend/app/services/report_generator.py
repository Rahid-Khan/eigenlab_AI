"""Phase 14 automated academic report generator.

Generated dynamically from the current PCA calculation record payload.
"""
from __future__ import annotations
import base64
import csv
import io
import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

SECTIONS = [
    "University cover page", "Project title", "Group members", "Course information",
    "Abstract", "Introduction", "Problem statement", "Project objectives",
    "Mathematical background", "Relevant formulas", "Input dataset",
    "Manual mathematical solution", "Complete intermediate calculations",
    "Algorithm explanation", "Python implementation", "Executed numerical results",
    "Mathematical verification", "Interactive visualization snapshots",
    "AI and ML applications", "Results and discussion", "Limitations",
    "Conclusion", "References", "Appendix",
]

def _fmt(value, digits=6):
    return f"{float(value):.{digits}g}"

def _chart_png_svg(data: dict) -> tuple[bytes, bytes]:
    eigenvalues = data["eigenvalues"]
    labels = [f"PC{i+1}" for i in range(len(eigenvalues))]
    fig, axes = plt.subplots(1, 2, figsize=(9, 3.6))
    axes[0].bar(labels, eigenvalues, color="#34D399")
    axes[0].set_title("Scree plot")
    axes[0].set_ylabel("Eigenvalue")
    axes[1].plot(range(1, len(eigenvalues) + 1), data["cumulative_percent"],
                 marker="o", color="#3B82F6")
    axes[1].axhline(data.get("target_percent", 90), color="#FBBF24", linestyle="--")
    axes[1].set_title("Cumulative explained variance (%)")
    axes[1].set_xlabel("Components")
    fig.tight_layout()
    png, svg = io.BytesIO(), io.BytesIO()
    fig.savefig(png, format="png", dpi=200)
    fig.savefig(svg, format="svg")
    plt.close(fig)
    return png.getvalue(), svg.getvalue()

def _table(rows, col_widths=None):
    table = Table(rows, colWidths=col_widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111C30")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#243247")),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    return table

def _footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#475569"))
    canvas.drawString(2 * cm, 1.2 * cm, "EigenLab AI — Group 5 — Linear Algebra")
    canvas.drawRightString(A4[0] - 2 * cm, 1.2 * cm, f"Page {doc.page}")
    canvas.restoreState()

def generate_full_report(data: dict) -> dict:
    """Return all export payloads (base64 where binary) from current calculation."""
    png, svg = _chart_png_svg(data)
    names = data.get("feature_names", [])
    retained = _fmt(data["retained_percent"], 5)
    sections_text = {
        "University cover page": "City University of Science and Information Technology, Peshawar.",
        "Project title": "EigenLab AI — Interactive Eigenvalue, Eigenvector and PCA Laboratory.",
        "Group members": "Group 5. Leader: Faizul Hasnain. Members: [Fill names and roll numbers].",
        "Course information": "Linear Algebra — BS Computer Science (Artificial Intelligence). Written assignment 10 marks; class presentation 6 marks.",
        "Abstract": f"This report applies Principal Component Analysis to the current dataset. {data['k']} component(s) retain {retained}% of sample variance with reconstruction MSE {_fmt(data['mse'])}.",
        "Introduction": "Eigenvalues and eigenvectors expose invariant directions of a linear transformation; PCA uses covariance eigenvectors for feature extraction, dimensionality reduction and compression.",
        "Problem statement": "Correlated high-dimensional features are difficult to visualize, store and use in machine learning. PCA finds lower-dimensional directions retaining maximum variance.",
        "Project objectives": "Understand eigenvalues/eigenvectors, generate characteristic equations, solve systems, visualize transformations, and apply PCA honestly with verification.",
        "Mathematical background": "For a square matrix A, an eigenvector v satisfies Av = lambda v. For centered data Xc, covariance C = Xc^T Xc/(n-1) is symmetric, so its eigenvectors are orthogonal principal directions.",
        "Relevant formulas": "mu_j = (1/n) sum x_ij; Xc = X - mu; C = Xc^T Xc/(n-1); Cv_i = lambda_i v_i; EVR_i = lambda_i/sum lambda_j x 100; Z = XcW; Xhat = ZW^T + mu; MSE = mean((X-Xhat)^2).",
        "Input dataset": f"Features: {', '.join(names)}. Observations: {len(data['observations'])}. Units: {data.get('units') or 'not specified'}.",
        "Manual mathematical solution": f"Means are {[_fmt(v) for v in data['mean']]}. Centering, covariance formation and eigen-decomposition follow the formulas above; the executed values below are the manual-checkable intermediate results.",
        "Complete intermediate calculations": "Centered data, covariance matrix, eigenvalues, explained variance, scores and reconstruction are tabulated in this report from the current calculation.",
        "Algorithm explanation": "Validate data, handle missing values explicitly, center, optionally standardize, form covariance, sort eigenpairs descending, select k by target or manually, project, reconstruct and verify.",
        "Python implementation": "FastAPI backend with NumPy/SciPy/SymPy/scikit-learn verification and a React/TypeScript frontend. A reproduction script and Jupyter notebook are included in the exports.",
        "Executed numerical results": f"Eigenvalues: {[_fmt(v) for v in data['eigenvalues']]}. Retained variance: {retained}%. MSE {_fmt(data['mse'])}, RMSE {_fmt(data['rmse'])}.",
        "Mathematical verification": f"Checks: {data.get('checks', {})}. Eigen residual: {data.get('eigen_residual')}.",
        "Interactive visualization snapshots": "Scree and cumulative-variance snapshot generated from the current calculation is embedded below; PNG and SVG graphs are exported separately.",
        "AI and ML applications": "Preprocessing, visualization, compression, denoising and feature extraction. PCA must be fitted on training data only in ML pipelines.",
        "Results and discussion": f"Keeping {data['k']} of {len(names)} feature dimension(s) retains {retained}% variance. Feature reduction, retained variance and storage savings are different quantities.",
        "Limitations": "Synthetic classroom data does not prove real-world performance. Retained variance is not classification accuracy; discarded components can hide important signals.",
        "Conclusion": "Eigen-decomposition of covariance gives an interpretable, verifiable route from correlated features to compact principal components.",
        "References": "Strang, Linear Algebra and Its Applications; Jolliffe & Cadima, Principal Component Analysis: a review and recent developments (2016); scikit-learn documentation.",
        "Appendix": f"Calculation record: {(data.get('calculation_record') or {}).get('id', 'current session')}. Method: {data.get('method')}.",
    }

    buffer = io.BytesIO()
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("Title2", parent=styles["Title"], fontSize=24, leading=30)
    heading = ParagraphStyle("Heading", parent=styles["Heading1"], fontSize=15, leading=19,
                             textColor=colors.HexColor("#0D1424"), spaceBefore=14)
    body = ParagraphStyle("Body", parent=styles["BodyText"], fontSize=10.5, leading=15)
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm,
                            title="EigenLab AI Group 5 Report", author="Group 5")
    story = []
    for index, section in enumerate(SECTIONS, start=1):
        if index == 1:
            story.append(Spacer(1, 5*cm))
            story.append(Paragraph("EigenLab AI", title_style))
            story.append(Spacer(1, 0.6*cm))
        story.append(Paragraph(f"{index}. {section}", heading))
        story.append(Paragraph(sections_text[section], body))
        story.append(Spacer(1, 0.25*cm))
        if section == "Input dataset":
            rows = [["#"] + names] + [
                [str(i+1)] + [_fmt(v) for v in row]
                for i, row in enumerate(data["observations"][:20])
            ]
            story.append(_table(rows))
        if section == "Complete intermediate calculations":
            story.append(Paragraph("Covariance matrix", body))
            rows = [[""] + names] + [
                [names[i] if i < len(names) else f"F{i+1}"] + [_fmt(v) for v in row]
                for i, row in enumerate(data["covariance"])
            ]
            story.append(_table(rows))
            story.append(Spacer(1, 0.3*cm))
            rows = [["Component", "Eigenvalue", "Explained %", "Cumulative %"]] + [
                [f"PC{i+1}", _fmt(v), _fmt(data["shares_percent"][i], 5),
                 _fmt(data["cumulative_percent"][i], 5)]
                for i, v in enumerate(data["eigenvalues"])
            ]
            story.append(_table(rows))
        if section == "Interactive visualization snapshots":
            story.append(Image(io.BytesIO(png), width=16*cm, height=6.4*cm))
        if index in (4, 10, 17):
            story.append(PageBreak())
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    pdf = buffer.getvalue()

    # CSV / JSON / reproduction script / notebook
    csv_buffer = io.StringIO()
    writer = csv.writer(csv_buffer)
    writer.writerow(["component", "eigenvalue", "explained_percent", "cumulative_percent"])
    for i, value in enumerate(data["eigenvalues"]):
        writer.writerow([f"PC{i+1}", value, data["shares_percent"][i],
                         data["cumulative_percent"][i]])
    script = f'''"""Reproduce the current EigenLab AI PCA calculation."""
import numpy as np

X = np.array({data["observations"]!r}, dtype=float)
mean = X.mean(axis=0)
centered = X - mean
covariance = centered.T @ centered / (len(X) - 1)
eigenvalues, eigenvectors = np.linalg.eigh(covariance)
order = np.argsort(eigenvalues)[::-1]
eigenvalues, eigenvectors = eigenvalues[order], eigenvectors[:, order]
k = {data["k"]}
scores = centered @ eigenvectors[:, :k]
reconstruction = scores @ eigenvectors[:, :k].T + mean
print("mean", mean)
print("covariance", covariance)
print("eigenvalues", eigenvalues)
print("retained %", eigenvalues[:k].sum() / eigenvalues.sum() * 100)
print("MSE", np.mean((X - reconstruction) ** 2))
'''
    notebook = {
        "cells": [
            {"cell_type": "markdown", "metadata": {},
             "source": ["# EigenLab AI — PCA reproduction\n",
                        f"Retained variance {retained}% with k={data['k']}."]},
            {"cell_type": "code", "execution_count": None, "metadata": {},
             "outputs": [], "source": script.splitlines(True)},
        ],
        "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python",
                                    "name": "python3"}},
        "nbformat": 4, "nbformat_minor": 5,
    }
    return {
        "sections": SECTIONS,
        "pdf_base64": base64.b64encode(pdf).decode(),
        "pptx_base64": data.get("presentation_pptx_base64", ""),
        "csv": csv_buffer.getvalue(),
        "json": json.dumps({k: v for k, v in data.items() if not k.endswith("_base64")},
                           indent=2, default=str),
        "png_base64": base64.b64encode(png).decode(),
        "svg": svg.decode(),
        "python_script": script,
        "jupyter_notebook": json.dumps(notebook, indent=2),
        "calculation_record": data.get("calculation_record"),
    }
