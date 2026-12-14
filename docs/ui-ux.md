# EigenLab AI — Phase 11 Professional UI/UX

Visual identity: main #080D19, sidebar #0D1424, card #111C30, blue #3B82F6,
cyan #22D3EE, eigenvector green #34D399, violet #8B5CF6, amber #FBBF24,
error #F87171, text #F8FAFC/#94A3B8, border #243247. Dark and light modes
(Settings, persisted locally). Fonts bundled locally via Fontsource for
offline use: Manrope headings, Inter body, JetBrains Mono code, KaTeX math.

Sidebar: Dashboard, Eigenvalue Solver, Eigenvector Solver, Matrix
Laboratory, PCA Laboratory, Image Compression, AI Applications,
2D Visualization, 3D Visualization, Step-by-Step Learning, Examples
Library, Calculation History, Reports, Presentation Mode, Theory and
Formulas, Settings.

Dashboard: project title/description, Start calculation, interactive formula
preview, solver/PCA/image shortcuts, recent calculations from the real
calculation-record store, built-in examples with provenance, learning
progress guidance and presentation launch. No fabricated statistics.

Solver workspace uses responsive panel grids with resizable/collapsible
panel styles; smaller screens reorganize vertically. Large matrices and
formulas scroll inside their own containers; keyboard focus is visible.

Responsive Playwright test checks 320x568, 375x812, 430x932, 768x1024,
1280x720, 1366x768, 1440x900, 1920x1080, 2560x1440 and 3840x2160 for
unintended horizontal page scrolling.
