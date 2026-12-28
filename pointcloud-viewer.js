window.driveweavePointViewerReady = Promise.all([
  import('three'),
  import('three/addons/controls/OrbitControls.js'),
  import('three/addons/loaders/PLYLoader.js')
]).then(function (modules) {
  const THREE = modules[0];
  const OrbitControls = modules[1].OrbitControls;
  const PLYLoader = modules[2].PLYLoader;
  const viewers = new WeakMap();

  function createViewer(container) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f9f8);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100000);
    camera.position.set(-28, 0, 22.5);
    camera.up.set(0, 0, 1);
    camera.lookAt(0, 0, 1.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute('aria-label', 'Interactive point cloud. Click here, then use W A S D, E, and Q to move.');
    const loading = document.createElement('div');
    loading.className = 'pc-point-loading';
    loading.innerHTML = '<div class="pc-point-loading-content">' +
      '<div class="pc-point-loading-label">LOADING POINT CLOUD</div>' +
      '<div class="pc-point-loading-message" role="status" aria-live="polite">Preparing viewer…</div>' +
      '<div class="pc-point-loading-percent">0%</div>' +
      '<div class="pc-point-loading-track" role="progressbar" aria-label="Point-cloud loading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>' +
      '</div>';
    container.replaceChildren(renderer.domElement, loading);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 1.5);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.update();

    renderer.domElement.addEventListener('pointerdown', function () {
      renderer.domElement.focus({ preventScroll: true });
    });
    renderer.domElement.addEventListener('keydown', function (event) {
      const key = event.key.toLowerCase();
      if (!['w', 'a', 's', 'd', 'e', 'q'].includes(key)) return;
      event.preventDefault();
      const distance = Math.max(camera.position.distanceTo(controls.target), 1);
      const speed = distance * 0.035;
      const forward = new THREE.Vector3().subVectors(controls.target, camera.position);
      forward.z = 0;
      if (forward.lengthSq() < 1e-8) forward.set(1, 0, 0);
      forward.normalize();
      const right = new THREE.Vector3(-forward.y, forward.x, 0).normalize();
      const movement = new THREE.Vector3();
      if (key === 'w') movement.addScaledVector(forward, speed);
      if (key === 's') movement.addScaledVector(forward, -speed);
      if (key === 'a') movement.addScaledVector(right, speed);
      if (key === 'd') movement.addScaledVector(right, -speed);
      if (key === 'e') movement.z += speed;
      if (key === 'q') movement.z -= speed;
      camera.position.add(movement);
      controls.target.add(movement);
      controls.update();
    });

    const loader = new PLYLoader();
    const state = { scene, camera, renderer, controls, loader, points: null, request: 0, path: '', loading };
    viewers.set(container, state);

    function resize() {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    function animate() {
      state.request = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
    return state;
  }

  function materialFor(geometry) {
    const hasColors = geometry.hasAttribute('color');
    return new THREE.PointsMaterial({
      size: 0.04,
      sizeAttenuation: true,
      vertexColors: hasColors,
      color: hasColors ? 0xffffff : 0x4c9b7c,
    });
  }

  function load(container, path) {
    let state = viewers.get(container);
    if (!state) state = createViewer(container);
    if (state.path === path && state.points) return Promise.resolve();
    state.path = path;
    container.setAttribute('aria-busy', 'true');
    state.loading.classList.remove('is-hidden', 'pc-point-loading-error');
    state.loading.querySelector('.pc-point-loading-label').textContent = 'LOADING POINT CLOUD';
    state.loading.querySelector('.pc-point-loading-message').textContent = 'Downloading point cloud…';
    state.loading.querySelector('.pc-point-loading-percent').textContent = '0%';
    state.loading.querySelector('.pc-point-loading-track span').style.width = '0%';
    state.loading.querySelector('.pc-point-loading-track').setAttribute('aria-valuenow', '0');
    return new Promise(function (resolve, reject) {
      state.loader.load(path, function (geometry) {
        if (state.points) {
          state.scene.remove(state.points);
          state.points.geometry.dispose();
          state.points.material.dispose();
        }
        geometry.computeBoundingSphere();
        state.points = new THREE.Points(geometry, materialFor(geometry));
        state.scene.add(state.points);
        container.setAttribute('aria-busy', 'false');
        state.loading.querySelector('.pc-point-loading-percent').textContent = '100%';
        state.loading.querySelector('.pc-point-loading-track span').style.width = '100%';
        state.loading.querySelector('.pc-point-loading-track').setAttribute('aria-valuenow', '100');
        state.loading.querySelector('.pc-point-loading-message').textContent = 'Ready';
        window.setTimeout(function () { state.loading.classList.add('is-hidden'); }, 180);
        resolve();
      }, function (event) {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          state.loading.querySelector('.pc-point-loading-percent').textContent = progress + '%';
          state.loading.querySelector('.pc-point-loading-track span').style.width = progress + '%';
          state.loading.querySelector('.pc-point-loading-track').setAttribute('aria-valuenow', String(progress));
        } else {
          state.loading.querySelector('.pc-point-loading-message').textContent = 'Downloading point cloud…';
        }
      }, function (error) {
        container.setAttribute('aria-busy', 'false');
        state.loading.classList.add('pc-point-loading-error');
        state.loading.querySelector('.pc-point-loading-label').textContent = 'LOAD FAILED';
        state.loading.querySelector('.pc-point-loading-message').textContent = 'Unable to load this point cloud. Refresh to retry.';
        reject(error);
      });
    });
  }

  return { load: load };
});
