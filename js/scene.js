import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, cube, controls;

export function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const grid = new THREE.GridHelper(10, 20, 0x001133, 0x001133);
    scene.add(grid);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(4, 3, 6);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.domElement.id = 'three-canvas';
    document.body.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);

    const edges = new THREE.EdgesGeometry(geometry);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x00ffff, linewidth: 2 });
    cube = new THREE.LineSegments(edges, lineMat);
    scene.add(cube);

    const solidMat = new THREE.MeshStandardMaterial({
        color: 0x003344, transparent: true, opacity: 0.3,
        roughness: 0.4, metalness: 0.6
    });
    cube.add(new THREE.Mesh(geometry, solidMat));

    scene.add(new THREE.AmbientLight(0x112233, 2));
    const dirLight = new THREE.DirectionalLight(0x00ffff, 3);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
    });
}

export function updateCube(transform) {
    if (!cube) return;
    if (controls) controls.enabled = false;
    // Direct set — instant, no lerp
    cube.position.x = transform.x;
    cube.position.y = transform.y;
    cube.position.z = transform.z;
    cube.rotation.y += 0.02;
}

export function resetCube() {
    if (!cube) return;
    cube.position.set(0, 0, 0);
    cube.rotation.set(0, 0, 0);
    cube.scale.set(1, 1, 1);
    if (controls) controls.enabled = true;
}

export function disableOrbitControls() { if (controls) controls.enabled = false; }
export function enableOrbitControls()  { if (controls) controls.enabled = true;  }

export function animate() {
    if (!renderer) return;
    requestAnimationFrame(animate);
    if (controls) controls.update();
    renderer.render(scene, camera);
}
