# EigenLab AI — Phase 8 Real-World AI Demonstrations

1. Machine vibration monitoring: original synthetic Group 5 dataset with
   permanent regression test (mean [3,3], covariance [[10/3,8/3],[8/3,10/3]],
   eigenvalues 6 and 2/3, EVR 90/10%, reconstruction rows 1.5/4.5, MSE 0.25).
2. Image compression laboratory: upload/validate image, resize locally to at
   most 96px, grayscale or RGB processing documented in UI, PCA per channel
   with image rows as observations and columns as features, component slider,
   original/reconstructed/difference views, retained variance, MSE, PSNR,
   reconstruction time, estimated storage and actual exported PNG size.
3. Iris ML feature reduction: real Iris data, distributions, covariance,
   4D to 2D PCA, visual scores data, logistic regression before/after PCA,
   identical stratified split and seed 42, scaler/PCA fitted on training data
   only, training times, accuracies and confusion matrices. Actual measured
   results are reported; PCA is not claimed to automatically improve accuracy.
4. Handwritten digits: real scikit-learn digits, original image, 64-pixel
   feature vector, principal-component/reduced vector, reconstructed digit,
   interactive k and component-effect table.
