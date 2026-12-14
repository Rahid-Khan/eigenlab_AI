import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/** Interactive 3D transformation: unit sphere -> ellipsoid via actual matrix. */
export default function ThreeTransform({ result }: { result: any }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoom, setZoom] = useState(9);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (!mountRef.current) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    const camera = new THREE.PerspectiveCamera(45, 1.4, 0.1, 100);
    camera.position.set(zoom, zoom * 0.7, zoom);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(640, 460);
    mountRef.current.replaceChildren(renderer.domElement);
    scene.add(new THREE.AxesHelper(3));
    scene.add(new THREE.GridHelper(6, 6, 0x8a949a, 0xd8dcdf));

    const group = new THREE.Group();
    scene.add(group);
    // Unit sphere (wireframe) and transformed ellipsoid from actual matrix A.
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x8fb7c9, wireframe: true, transparent: true, opacity: 0.35 }),
    );
    group.add(sphere);
    const ellipsoid = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 20),
      new THREE.MeshBasicMaterial({ color: 0x087663, wireframe: true, transparent: true, opacity: 0.55 }),
    );
    const m = result.matrix;
    const matrix4 = new THREE.Matrix4().set(
      m[0][0], m[0][1], m[0][2], 0,
      m[1][0], m[1][1], m[1][2], 0,
      m[2][0], m[2][1], m[2][2], 0,
      0, 0, 0, 1,
    );
    ellipsoid.applyMatrix4(matrix4);
    group.add(ellipsoid);

    const arrow = (vector: number[], color: number) => {
      const direction = new THREE.Vector3(vector[0], vector[1], vector[2]);
      const length = direction.length();
      if (length > 1e-9) {
        group.add(new THREE.ArrowHelper(direction.clone().normalize(), new THREE.Vector3(), length, color, 0.25, 0.14));
      }
    };
    arrow(result.vector, 0xa56112);            // original vector
    arrow(result.transformed_vector, 0xb12a52); // transformed vector
    // Eigenvector directions (real parts) and eigenvector planes.
    result.eigenvalues.forEach((eigen: any, i: number) => {
      if (Math.abs(eigen.imaginary) > 1e-9) return;
      const vector = [result.eigenvectors_real[0][i], result.eigenvectors_real[1][i], result.eigenvectors_real[2][i]];
      arrow(vector.map((v: number) => v * 2), 0x5c48a5);
      arrow(vector.map((v: number) => -v * 2), 0x5c48a5);
    });

    let dragging = false; let lastX = 0; let lastY = 0;
    const onDown = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      group.rotation.y += (event.clientX - lastX) * 0.01;
      group.rotation.x += (event.clientY - lastY) * 0.01;
      lastX = event.clientX; lastY = event.clientY;
    };
    const onUp = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (autoRotate && !dragging) group.rotation.y += 0.006;
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
    };
  }, [result, autoRotate, zoom, resetKey]);

  return (
    <section className="card chart-card">
      <h3>3D transformation — unit sphere to ellipsoid</h3>
      <div ref={mountRef} aria-label="Interactive 3D transformation visualization" />
      <div className="button-row">
        <label className="check">
          <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
          Automatic camera rotation
        </label>
        <label className="field">Zoom
          <input type="range" min={5} max={16} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
        <button onClick={() => setResetKey((key) => key + 1)}>Reset camera</button>
        <button onClick={() => mountRef.current?.requestFullscreen?.()}>Fullscreen</button>
      </div>
      <p className="muted">Drag to rotate. Yellow = original vector, pink = transformed vector,
        blue = eigenvector directions, wireframe sphere becomes the ellipsoid under the actual matrix.</p>
    </section>
  );
}
