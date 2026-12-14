# Presenting the sensor example

Open **Presentation Mode**. The default ten slides use four synthetic pairs of vibration readings. The worked example stays fixed even if you change the PCA editor. Slide 9 compares the manual result with the Python sensor calculation. A cached result is labeled when the backend is offline.

| Speaker | Slides | Demonstration |
| --- | --- | --- |
| 1 | 1–2 | Ask whether one score can describe both sensors. Compare the first two readings. |
| 2 | 3–4 | Subtract the means and compute the covariance using the four cross-products. |
| 3 | 5–6 | Solve the characteristic equation for 3C, divide its roots by three and explain the two directions. |
| 4 | 7–8 | Calculate the variance share and reconstruct the first observation. |
| 5 | 9–10 | Verify the error and explain when sensor disagreement might signal a fault. |

Use the arrow keys to move between slides. Press F for fullscreen and Escape to exit. N toggles notes on the same screen as the audience. Enter speaker names there before presenting, then hide the notes.

Open **Presentation tools** to use the longer 22-slide overview, start playback or draw on a slide. Annotations clear on slide changes.

For a live demonstration, open PCA Laboratory and compare one component with two. One component retains 90% of sample variance and merges the first two observations. Ask whether losing the difference between the sensors is acceptable for the intended task.
