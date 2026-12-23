import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeScatter({ result }: { result: any }) {
  const mountRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mountRef.current || result.eigenvalues.length < 3) return;
    const scores = result.transformed_input.map((row: number[]) =>
      [0, 1, 2].map((component) => row.reduce((sum, value, j) => sum + value * result.components[j][component], 0)),
    );
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a2236);
    const camera = new THREE.PerspectiveCamera(45, 1.4, 0.1, 100);
    camera.position.set(6, 5, 8);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(640, 460);
    mountRef.current.replaceChildren(renderer.domElement);
    scene.add(new THREE.AxesHelper(3));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(scores.flat(), 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffca80, size: 0.22 }));
    scene.add(points);
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      points.rotation.y += 0.006;
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      geometry.dispose();
    };
  }, [result]);
  if (result.eigenvalues.length < 3) return null;
  return (
    <section className="card chart-card">
      <h3>Three.js PC score cloud</h3>
      <div ref={mountRef} aria-label="Three dimensional principal component score cloud" />
      <p className="muted">Actual backend PC scores rendered in WebGL; rotation is only the viewing angle.</p>
    </section>
  );
}
