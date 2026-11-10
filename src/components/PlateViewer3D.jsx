import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, RotateCcw, Layers } from 'lucide-react';

export default function PlateViewer3D({
  length = 200,
  breadth = 150,
  height = 25,
  rawLength = 205,
  rawBreadth = 155,
  rawHeight = 27,
  unit = 'mm',
  material = 'MS',
  chamfer = false,
  grindingRequired = false,
  grindingType = 'surface',
  description = 'Punch'
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const meshRef = useRef(null);
  const rawStockBoxRef = useRef(null);
  const chamferLinesRef = useRef(null);
  const animFrameRef = useRef(null);

  const [showRawEnvelope, setShowRawEnvelope] = useState(true);

  // Mouse interaction state
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const cameraAngleRef = useRef({ theta: Math.PI / 4, phi: Math.PI / 6, radius: 450 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      1,
      2500
    );
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(200, 350, 200);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.6);
    dirLight2.position.set(-200, 150, -200);
    scene.add(dirLight2);

    // Precision Grid
    const gridHelper = new THREE.GridHelper(500, 25, 0x38bdf8, 0x1f293d);
    gridHelper.position.y = -60;
    scene.add(gridHelper);

    updateCameraPosition();

    // Render Loop
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  const updateCameraPosition = () => {
    if (!cameraRef.current) return;
    const { theta, phi, radius } = cameraAngleRef.current;
    cameraRef.current.position.x = radius * Math.sin(theta) * Math.cos(phi);
    cameraRef.current.position.y = radius * Math.sin(phi);
    cameraRef.current.position.z = radius * Math.cos(theta) * Math.cos(phi);
    cameraRef.current.lookAt(0, 0, 0);
  };

  // Update Geometry, Material, and Raw Stock Envelope
  useEffect(() => {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;

    if (meshRef.current) {
      scene.remove(meshRef.current);
      if (meshRef.current.geometry) meshRef.current.geometry.dispose();
      meshRef.current = null;
    }

    if (rawStockBoxRef.current) {
      scene.remove(rawStockBoxRef.current);
      if (rawStockBoxRef.current.geometry) rawStockBoxRef.current.geometry.dispose();
      rawStockBoxRef.current = null;
    }

    if (chamferLinesRef.current) {
      scene.remove(chamferLinesRef.current);
      if (chamferLinesRef.current.geometry) chamferLinesRef.current.geometry.dispose();
      chamferLinesRef.current = null;
    }

    // Scale normalizer
    const maxDim = Math.max(parseFloat(rawLength) || 100, parseFloat(rawBreadth) || 100, parseFloat(rawHeight) || 20);
    const scaleFactor = 180 / Math.max(maxDim, 10);

    const l = Math.max((parseFloat(length) || 100) * scaleFactor, 15);
    const b = Math.max((parseFloat(breadth) || 100) * scaleFactor, 15);
    const h = Math.max((parseFloat(height) || 20) * scaleFactor, 6);

    const rawL = Math.max((parseFloat(rawLength) || 105) * scaleFactor, 16);
    const rawB = Math.max((parseFloat(rawBreadth) || 105) * scaleFactor, 16);
    const rawH = Math.max((parseFloat(rawHeight) || 22) * scaleFactor, 7);

    // Finished Plate Mesh
    const geometry = new THREE.BoxGeometry(l, h, b);

    let color = 0x8b9bb4; // MS
    let roughness = 0.4;
    let metalness = 0.75;

    if (material === 'Aluminium') {
      color = 0xd8e2ec;
      roughness = 0.3;
      metalness = 0.85;
    } else if (material === 'EN8') {
      color = 0x69788d;
      roughness = 0.35;
      metalness = 0.8;
    }

    const sideMaterial = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const topBottomMaterial = new THREE.MeshStandardMaterial({
      color: grindingRequired ? (material === 'Aluminium' ? 0xeef4fa : 0xa5b8cf) : color,
      roughness: grindingRequired ? 0.2 : roughness,
      metalness: grindingRequired ? 0.9 : metalness
    });

    const materials = [
      sideMaterial,
      sideMaterial,
      topBottomMaterial,
      topBottomMaterial,
      sideMaterial,
      sideMaterial
    ];

    const mesh = new THREE.Mesh(geometry, materials);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshRef.current = mesh;

    // Outer Raw Stock Envelope (+5mm L, +5mm B, +2mm H allowance)
    if (showRawEnvelope) {
      const rawGeometry = new THREE.BoxGeometry(rawL, rawH, rawB);
      const rawEdges = new THREE.EdgesGeometry(rawGeometry);
      const rawLineMaterial = new THREE.LineBasicMaterial({
        color: 0xf97316, // Orange margin wireframe
        linewidth: 1,
        transparent: true,
        opacity: 0.7
      });
      const rawBox = new THREE.LineSegments(rawEdges, rawLineMaterial);
      scene.add(rawBox);
      rawStockBoxRef.current = rawBox;
    }
  }, [length, breadth, height, rawLength, rawBreadth, rawHeight, material, chamfer, grindingRequired, grindingType, showRawEnvelope]);

  const handleMouseDown = (e) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;

    cameraAngleRef.current.theta += deltaX * 0.008;
    cameraAngleRef.current.phi = Math.max(
      0.1,
      Math.min(Math.PI / 2 - 0.05, cameraAngleRef.current.phi + deltaY * 0.008)
    );

    updateCameraPosition();
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    cameraAngleRef.current.radius = Math.max(
      200,
      Math.min(800, cameraAngleRef.current.radius + e.deltaY * 0.4)
    );
    updateCameraPosition();
  };

  const setViewPreset = (preset) => {
    if (preset === 'ISO') {
      cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 6, radius: 450 };
    } else if (preset === 'TOP') {
      cameraAngleRef.current = { theta: 0, phi: Math.PI / 2 - 0.05, radius: 450 };
    } else if (preset === 'FRONT') {
      cameraAngleRef.current = { theta: 0, phi: 0.15, radius: 450 };
    } else if (preset === 'SIDE') {
      cameraAngleRef.current = { theta: Math.PI / 2, phi: 0.15, radius: 450 };
    }
    updateCameraPosition();
  };

  return (
    <div className="glass-panel" style={{ padding: '1.25rem' }}>
      <div className="glass-panel-header" style={{ marginBottom: '0.75rem', paddingBottom: '0.65rem' }}>
        <div className="glass-panel-title">
          <Eye size={18} color="var(--accent-cyan)" />
          <span>Plate Preview (3D)</span>
        </div>
        <div className="viewport-overlay-controls" style={{ position: 'static' }}>
          <button
            id="btn-toggle-raw-envelope"
            type="button"
            className="viewport-btn"
            style={{
              color: showRawEnvelope ? 'var(--accent-orange)' : 'var(--text-muted)',
              borderColor: showRawEnvelope ? 'var(--accent-orange)' : 'var(--border-subtle)'
            }}
            onClick={() => setShowRawEnvelope(!showRawEnvelope)}
            title="Toggle Raw Stock Envelope (+5mm L, +5mm B, +2mm H)"
          >
            Raw Allowance
          </button>
          <button
            id="btn-view-iso"
            type="button"
            className="viewport-btn"
            onClick={() => setViewPreset('ISO')}
            title="Isometric View"
          >
            ISO
          </button>
          <button
            id="btn-view-top"
            type="button"
            className="viewport-btn"
            onClick={() => setViewPreset('TOP')}
            title="Top View"
          >
            TOP
          </button>
          <button
            id="btn-view-front"
            type="button"
            className="viewport-btn"
            onClick={() => setViewPreset('FRONT')}
            title="Front View"
          >
            FRONT
          </button>
          <button
            id="btn-view-reset"
            type="button"
            className="viewport-btn"
            onClick={() => setViewPreset('ISO')}
            title="Reset Angle"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <div
        className="viewport-3d-box"
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{ cursor: 'grab' }}
      >
        <div className="viewport-info-tag" style={{ flexDirection: 'column', gap: '0.2rem' }}>
          <div>
            <strong style={{ color: 'var(--accent-cyan)' }}>Finished:</strong> {length} × {breadth} × {height} {unit}
          </div>
          <div>
            <strong style={{ color: 'var(--accent-orange)' }}>Raw Stock:</strong> {rawLength} × {rawBreadth} × {rawHeight} {unit} (+5mm L, +5mm B, +2mm H)
          </div>
        </div>
      </div>
      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: 'center' }}>
        Solid: finished size · <span style={{ color: 'var(--accent-orange)' }}>Orange outline: raw blank</span>
      </p>
    </div>
  );
}
