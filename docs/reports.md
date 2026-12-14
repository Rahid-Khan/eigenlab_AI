# EigenLab AI — Phase 14 Automated Academic Reports

POST /api/reports/full generates a professional report dynamically from the
current PCA calculation. PDF structure (24 sections): university cover page,
project title, group members, course information, abstract, introduction,
problem statement, objectives, mathematical background, formulas, input
dataset, manual solution, intermediate calculations, algorithm, Python
implementation, executed results, verification, visualization snapshots,
AI/ML applications, results/discussion, limitations, conclusion, references,
appendix. Page numbers in footer; tables fit page width; embedded chart
snapshot at 200 dpi.

Exports: PDF, PowerPoint, CSV, JSON, PNG graphs, SVG graphs, Python
reproduction script and Jupyter Notebook — all from the same calculation.
Group member names/roll numbers remain placeholders until supplied.
