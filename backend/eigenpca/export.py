"""Exports generated from the same calculation record shown in the app."""
from __future__ import annotations

import io
import zipfile

import numpy as np
import pandas as pd

from .charts import cumulative_chart, projection_chart, scree_chart
from .eigenanalysis import EigenResult
from .pca import PCAResult


def _csv_bytes(frame: pd.DataFrame) -> bytes:
    return frame.to_csv(index=False).encode("utf-8")


def pca_arrays_zip(result: PCAResult, feature_names: list[str]) -> bytes:
    buffer = io.BytesIO()
    pc_names = [f"PC{i + 1}" for i in range(result.d)]
    files = {
        "observations.csv": pd.DataFrame(result.data, columns=feature_names),
        "centered_or_standardized.csv": pd.DataFrame(result.transformed_input, columns=feature_names),
        "covariance.csv": pd.DataFrame(result.covariance, columns=feature_names),
        "components_by_column.csv": pd.DataFrame(result.components, columns=pc_names),
        "scores.csv": pd.DataFrame(result.scores, columns=pc_names[: result.k]),
        "reconstruction.csv": pd.DataFrame(result.reconstruction, columns=feature_names),
        "residuals.csv": pd.DataFrame(result.residuals_data, columns=feature_names),
        "variance.csv": pd.DataFrame(
            {
                "component": pc_names,
                "eigenvalue": result.eigenvalues,
                "explained_percent": result.shares * 100,
                "cumulative_percent": result.cumulative * 100,
            }
        ),
        "summary.csv": pd.DataFrame(
            [
                {
                    "observations": result.n,
                    "features": result.d,
                    "k": result.k,
                    "standardized": result.standardized,
                    "retained_percent": result.retained_share * 100,
                    "mse": result.mse,
                    "rmse": result.rmse,
                    "total_squared_error": result.total_squared_error,
                    "method": result.method,
                }
            ]
        ),
    }
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, frame in files.items():
            archive.writestr(name, _csv_bytes(frame))
    return buffer.getvalue()


def eigen_arrays_zip(result: EigenResult) -> bytes:
    buffer = io.BytesIO()
    n = result.matrix.shape[0]
    files = {
        "matrix.csv": pd.DataFrame(result.matrix),
        "eigenvalues.csv": pd.DataFrame(
            {
                "eigenvalue_real": result.eigenvalues.real,
                "eigenvalue_imaginary": result.eigenvalues.imag,
                "relative_residual": result.residuals,
            }
        ),
        "eigenvectors_by_column_real.csv": pd.DataFrame(result.eigenvectors.real),
        "eigenvectors_by_column_imaginary.csv": pd.DataFrame(result.eigenvectors.imag),
        "summary.csv": pd.DataFrame(
            [
                {
                    "size": n,
                    "symmetric": result.symmetric,
                    "rank": result.rank,
                    "eigenvector_rank": result.eigenvector_rank,
                    "eigenvector_condition": result.condition,
                    "diagonalizable": result.diagonalizable,
                }
            ]
        ),
    }
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, frame in files.items():
            archive.writestr(name, _csv_bytes(frame))
    return buffer.getvalue()


def _table(frame: pd.DataFrame, digits: int = 6) -> str:
    headers = [str(column) for column in frame.columns]
    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
    ]
    for row in frame.itertuples(index=False):
        cells = []
        for value in row:
            if isinstance(value, (float, np.floating)):
                cells.append(f"{float(value):.{digits}g}")
            else:
                cells.append(str(value))
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines)


def pca_report_markdown(result: PCAResult, feature_names: list[str], units: str = "") -> str:
    pc_names = [f"PC{i + 1}" for i in range(result.d)]
    variance = pd.DataFrame(
        {
            "Component": pc_names,
            "Eigenvalue": result.eigenvalues,
            "Explained %": result.shares * 100,
            "Cumulative %": result.cumulative * 100,
        }
    )
    checks = "\n".join(f"- {'PASS' if ok else 'FAIL'}: {name}" for name, ok in result.checks.items())
    notes = "\n".join(f"- {note}" for note in result.notes)
    unit_text = f" Units: {units}." if units else ""
    return f"""# Group 5 — Eigenvalues, Eigenvectors and PCA

**Course:** Linear Algebra — BS Computer Science (AI)  
**Group leader:** Faizul Hasnain  
**Members / roll numbers:** [Fill in actual names and roll numbers]

## Problem and assumptions

Can {result.d} feature(s) be summarized with {result.k} principal component(s) while retaining
{result.retained_share * 100:.2f}% of the sample variance?{unit_text}
The calculation uses mean centering, sample covariance with denominator n - 1, and
{'standardization' if result.standardized else 'no standardization'}.
The supplied classroom example is synthetic; it does not establish real fault-detection performance.

## Method

1. Compute each feature mean and subtract it from every observation.
2. {'Divide by each sample standard deviation.' if result.standardized else 'Keep the original scale.'}
3. Form the sample covariance matrix C = X^T X / (n - 1).
4. Solve C v = lambda v. Each eigenvalue is the variance along its unit eigenvector.
5. Sort components by decreasing eigenvalue, project with Z = X W, and reconstruct with Z W^T.
6. Restore the original scale and mean before measuring MSE and RMSE.

Numerical method: {result.method}.

## Results

- Observations: {result.n}; features: {result.d}; retained components k: {result.k}
- Retained variance: {result.retained_share * 100:.4f}%
- MSE: {result.mse:.8g}; RMSE: {result.rmse:.8g}; total squared error: {result.total_squared_error:.8g}

### Variance by component

{_table(variance)}

### Observations

{_table(pd.DataFrame(result.data, columns=feature_names))}

### Centered{' and standardized' if result.standardized else ''} data

{_table(pd.DataFrame(result.transformed_input, columns=feature_names))}

### Covariance matrix

{_table(pd.DataFrame(result.covariance, columns=feature_names))}

### Component directions (columns)

{_table(pd.DataFrame(result.components, columns=pc_names))}

### Scores

{_table(pd.DataFrame(result.scores, columns=pc_names[:result.k]))}

### Reconstruction in original units

{_table(pd.DataFrame(result.reconstruction, columns=feature_names))}

## Independent verification

{checks}
- Relative eigen residual: {result.eigen_residual:.3e}

## Interpretation and limitations

{notes}
- Retained variance is not classification accuracy. A fault visible only in a discarded
  component can disappear after reduction.
- Fit means, scales and directions on training data only, then reuse them unchanged on
  validation and test data.
- Storage comparison must include scores, means, scales (if used) and component weights;
  file metadata is not part of that count.

## Reproducibility

Run `python -m pytest -q`, then launch the app with the supplied Windows launcher or
`streamlit run app.py`. Exported CSV arrays accompany this report in the application download.
"""


def eigen_report_markdown(result: EigenResult) -> str:
    values = pd.DataFrame(
        {
            "Eigenvalue (real)": result.eigenvalues.real,
            "Eigenvalue (imaginary)": result.eigenvalues.imag,
            "Relative residual": result.residuals,
        }
    )
    exact = result.exact
    exact_text = exact.reason or "Exact characteristic polynomial and eigenspace steps are shown in the application."
    if exact.characteristic is not None:
        exact_text += f"\n\nCharacteristic polynomial det(A - lambda I) = {exact.characteristic}"
        exact_text += f"\n\nFactored form: {exact.factored}"
    notes = "\n".join(f"- {note}" for note in result.notes)
    return f"""# Group 5 — Eigenanalysis Report

**Course:** Linear Algebra — BS Computer Science (AI)  
**Group leader:** Faizul Hasnain  
**Members / roll numbers:** [Fill in actual names and roll numbers]

## Problem

Find eigenvalues and eigenvectors satisfying A v = lambda v for the supplied square matrix.
A general square matrix is not treated as a covariance matrix.

## Matrix

{_table(pd.DataFrame(result.matrix))}

## Numerical results

{_table(values)}

- Symmetric: {result.symmetric}
- Matrix rank: {result.rank}
- Eigenvector rank: {result.eigenvector_rank}
- Eigenvector condition number: {result.condition:.6g}
- Reliable PDP^-1 diagonalization: {result.diagonalizable}

## Exact steps

{exact_text}

## Diagnostics

{notes}

## Verification

Each eigenpair was checked with the relative residual ||A v - lambda v|| / (||A|| + |lambda|).
Repeated roots are claimed only when exact algebra establishes their multiplicity.
"""


def _figure_png(fig) -> io.BytesIO:
    buffer = io.BytesIO()
    fig.savefig(buffer, format="png", dpi=180, facecolor=fig.get_facecolor(), bbox_inches="tight")
    buffer.seek(0)
    return buffer


def pca_pdf_report(result: PCAResult, feature_names: list[str], units: str = "") -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=16 * mm, bottomMargin=16 * mm)
    styles = getSampleStyleSheet()
    story = []
    story.append(Paragraph("Group 5 — Eigenvalues, Eigenvectors and PCA", styles["Title"]))
    story.append(Paragraph("Linear Algebra — BS Computer Science (AI)", styles["Heading2"]))
    story.append(Paragraph("Group leader: Faizul Hasnain<br/>Members / roll numbers: [Fill in actual names and roll numbers]", styles["BodyText"]))
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph("Problem and assumptions", styles["Heading1"]))
    story.append(
        Paragraph(
            f"Can {result.d} feature(s) be summarized with {result.k} principal component(s) while retaining "
            f"{result.retained_share * 100:.2f}% of sample variance? The calculation uses mean centering, "
            f"sample covariance C = X<sup>T</sup>X/(n-1), and "
            f"{'standardization' if result.standardized else 'no standardization'}. "
            f"{('Units: ' + units + '. ') if units else ''}"
            "The supplied classroom example is synthetic and does not establish real fault-detection performance.",
            styles["BodyText"],
        )
    )
    story.append(Paragraph("Derivation", styles["Heading1"]))
    story.append(
        Paragraph(
            "For a unit direction v, the variance of the projected centered data Xv is v<sup>T</sup>Cv. "
            "Maximizing it subject to v<sup>T</sup>v = 1 gives Cv = lambda v, and the maximum variance is the "
            "largest eigenvalue. Scores are Z = XW and reconstruction is ZW<sup>T</sup>, followed by restoring "
            "scale and mean.",
            styles["BodyText"],
        )
    )
    story.append(Paragraph("Results", styles["Heading1"]))
    rows = [["Component", "Eigenvalue", "Explained %", "Cumulative %"]]
    for i in range(result.d):
        rows.append([f"PC{i + 1}", f"{result.eigenvalues[i]:.6g}", f"{result.shares[i] * 100:.3f}", f"{result.cumulative[i] * 100:.3f}"])
    table = Table(rows, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0c2333")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#385569")),
                ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#e8f4f1")]),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 4 * mm))
    story.append(
        Paragraph(
            f"Retained variance: <b>{result.retained_share * 100:.4f}%</b>. MSE: <b>{result.mse:.8g}</b>. "
            f"RMSE: <b>{result.rmse:.8g}</b>. Total squared error: <b>{result.total_squared_error:.8g}</b>.",
            styles["BodyText"],
        )
    )
    for fig in [projection_chart(result, feature_names), scree_chart(result), cumulative_chart(result)]:
        story.append(Spacer(1, 5 * mm))
        story.append(Image(_figure_png(fig), width=165 * mm, height=118 * mm, kind="proportional"))
    story.append(PageBreak())
    story.append(Paragraph("Verification", styles["Heading1"]))
    for name, ok in result.checks.items():
        story.append(Paragraph(f"{'PASS' if ok else 'FAIL'} — {name}", styles["BodyText"]))
    story.append(Paragraph(f"Relative eigen residual: {result.eigen_residual:.3e}", styles["BodyText"]))
    story.append(Paragraph("Interpretation and limitations", styles["Heading1"]))
    for note in result.notes:
        story.append(Paragraph(f"• {note}", styles["BodyText"]))
    story.append(
        Paragraph(
            "• Retained variance is not classification accuracy. A fault visible only in a discarded component can disappear.<br/>"
            "• Fit means, scales and directions on training data only.<br/>"
            "• Each member should be able to reproduce the manual example and explain one verification check.",
            styles["BodyText"],
        )
    )
    story.append(Paragraph("Reproducibility", styles["Heading1"]))
    story.append(
        Paragraph(
            "Run <font face='Courier'>python -m pytest -q</font>, then launch with the Windows launcher or "
            "<font face='Courier'>streamlit run app.py</font>. The CSV export contains every underlying array.",
            styles["BodyText"],
        )
    )
    doc.build(story)
    return buffer.getvalue()


def presentation_pptx(result: PCAResult, feature_names: list[str]) -> bytes:
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.util import Inches, Pt

    navy = RGBColor(0x0C, 0x23, 0x33)
    mint = RGBColor(0x80, 0xE5, 0xCA)
    amber = RGBColor(0xFF, 0xCA, 0x80)
    white = RGBColor(0xF2, 0xF6, 0xF5)

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    def add_slide(title: str, bullets: list[str], notes: str, image=None):
        slide = prs.slides.add_slide(blank)
        background = slide.background.fill
        background.solid()
        background.fore_color.rgb = navy
        title_box = slide.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(12.1), Inches(0.8))
        paragraph = title_box.text_frame.paragraphs[0]
        paragraph.text = title
        paragraph.font.size = Pt(34)
        paragraph.font.bold = True
        paragraph.font.color.rgb = white
        text_width = Inches(6.0) if image is not None else Inches(12.1)
        box = slide.shapes.add_textbox(Inches(0.65), Inches(1.35), text_width, Inches(5.7))
        frame = box.text_frame
        frame.word_wrap = True
        for i, bullet in enumerate(bullets):
            p = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
            p.text = bullet
            p.font.size = Pt(22)
            p.font.color.rgb = mint if i == 0 else white
            p.space_after = Pt(14)
        if image is not None:
            slide.shapes.add_picture(image, Inches(6.9), Inches(1.25), width=Inches(5.9), height=Inches(5.4))
        slide.notes_slide.placeholders[1].text = notes
        footer = slide.shapes.add_textbox(Inches(0.6), Inches(7.05), Inches(12.1), Inches(0.3))
        footer.text_frame.paragraphs[0].text = "Group 5 · Eigenvalues, Eigenvectors and PCA · BS Computer Science (AI)"
        footer.text_frame.paragraphs[0].font.size = Pt(11)
        footer.text_frame.paragraphs[0].font.color.rgb = amber
        return slide

    retained = result.retained_share * 100
    add_slide(
        "Can one number describe two vibration sensors?",
        [
            f"{retained:.1f}% of sample variance is retained with k = {result.k}.",
            "Eigenvalues, eigenvectors and principal component analysis (PCA)",
            "Group 5 · Leader: Faizul Hasnain",
            "[Fill in member names and roll numbers]",
        ],
        "Speaker 1: State the question, the synthetic-data limitation, and ask what the discarded variance might contain.",
    )
    add_slide(
        "Two sensors on one machine",
        [
            f"{result.n} observations and {result.d} features: {', '.join(feature_names)}.",
            "Each row is one time window.",
            "Goal: track shared vibration with fewer features.",
            "These classroom readings are synthetic.",
        ],
        "Speaker 1: Explain rows, columns, units, and why IDs must never be used as features.",
    )
    add_slide(
        "Center both columns at zero",
        [
            "Means: " + ", ".join(f"{name} = {value:.4g}" for name, value in zip(feature_names, result.mean)),
            "Subtract the mean vector from every row.",
            "Centered columns sum to zero.",
            "Handoff: how do the sensors vary together?",
        ],
        "Speaker 2: Work one row by hand and explain that PCA studies variation around the mean.",
    )
    add_slide(
        "How much do the sensors vary together?",
        [
            "Sample covariance: C = X^T X / (n - 1).",
            f"Total variance (trace of C): {np.trace(result.covariance):.6g}.",
            "Positive covariance means features tend to rise together.",
            "The covariance matrix is symmetric.",
        ],
        "Speaker 2: Show the cross-product sum and explain division by n - 1.",
    )
    add_slide(
        "Find the variance along each axis",
        [
            "An eigenvector satisfies C v = lambda v.",
            "Eigenvalues: " + ", ".join(f"{value:.6g}" for value in result.eigenvalues),
            "The largest eigenvalue is the maximum projected variance.",
            "Characteristic equation: det(C - lambda I) = 0.",
        ],
        "Speaker 3: Factor the manual characteristic polynomial; do not merely read the app output.",
    )
    add_slide(
        "Shared motion or disagreement?",
        [
            "PC1 direction: " + ", ".join(f"{value:.4f}" for value in result.components[:, 0]),
            ("PC2 direction: " + ", ".join(f"{value:.4f}" for value in result.components[:, 1])) if result.d > 1 else "Only one feature is present.",
            "Components are unit length and mutually orthogonal.",
            "Reversing an arrow gives the same axis.",
        ],
        "Speaker 3: Normalize one eigenvector by hand and check orthogonality with a dot product.",
    )
    add_slide(
        "Project each reading onto the retained components",
        [
            f"Retained variance: {retained:.2f}%.",
            "Scores are Z = X W.",
            "Reconstruction is Z W^T, then restore mean and scale.",
            "Dashed lines are perpendicular projection errors.",
        ],
        "Speaker 4: Hide the projection, ask the class to predict one landing point, then reveal it.",
        image=_figure_png(projection_chart(result, feature_names)),
    )
    add_slide(
        "What does the model lose?",
        [
            f"MSE = {result.mse:.6g}",
            f"RMSE = {result.rmse:.6g}",
            f"Total squared error = {result.total_squared_error:.6g}",
            "Observations differing only in discarded directions can become identical.",
        ],
        "Speaker 4: Connect discarded eigenvalues to reconstruction error and name a fault PCA could hide.",
        image=_figure_png(cumulative_chart(result)),
    )
    checks = [f"{'PASS' if ok else 'FAIL'}: {name}" for name, ok in result.checks.items()]
    add_slide(
        "Verify the result in Python",
        checks + [f"Relative eigen residual: {result.eigen_residual:.3e}"],
        "Speaker 5: Run the demo and tests live; compare k = 1 with full reconstruction.",
        image=_figure_png(scree_chart(result)),
    )
    add_slide(
        "When does one score save space?",
        [
            f"Raw values: {result.n * result.d}; scores: {result.n * result.k}.",
            "Also store means, scales if used, and component weights.",
            "Test on new data before using PCA for fault detection.",
            "Question: what if the fault only changes the discarded component?",
        ],
        "Speaker 5: Explain storage honestly, including model values, then close with the limitation question.",
    )

    buffer = io.BytesIO()
    prs.save(buffer)
    return buffer.getvalue()
