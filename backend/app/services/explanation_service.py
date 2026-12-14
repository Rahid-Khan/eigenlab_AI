def eigen_explanation(result: dict) -> list[str]:
    return [
        "An eigenvector keeps its direction under the transformation: A v = λ v.",
        "The characteristic equation det(A − λI) = 0 gives the eigenvalues.",
        "Substituting each eigenvalue into A − λI and row-reducing gives its eigenspace.",
        *result.get("notes", []),
    ]

def pca_explanation(result: dict) -> list[str]:
    return [
        "Center each feature so PCA measures variation around the mean.",
        "The covariance matrix C = XᵀX/(n−1) records variance and co-variation.",
        "Eigenvectors of C are principal directions; eigenvalues are variance along them.",
        "Scores Z = XW compress the data; reconstruction ZWᵀ restores an approximation.",
        *result.get("notes", []),
    ]

def transform_explanation(result: dict) -> list[str]:
    return [
        "Matrix columns are the images of the basis vectors.",
        "The determinant is the signed area scaling factor.",
        "Eigenvector directions are stretched without rotating off their line.",
        *result.get("notes", []),
    ]
