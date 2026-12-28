(function () {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('is-open');
        menu.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const caseVideo = document.querySelector('[data-case-video]');
  document.querySelectorAll('.case-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.case-tab').forEach(function (item) {
        item.classList.remove('is-active');
        item.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      caseVideo.src = tab.dataset.video;
      caseVideo.load();
      caseVideo.play().catch(function () {});
    });
  });

  const pointCaseButtons = document.querySelectorAll('[data-point-case]');
  const pointViewers = document.querySelectorAll('[data-point-method]');
  const pointGroundTruth = document.querySelector('[data-pc-gt-images]');
  const pointGroundTruthCaption = document.querySelector('[data-pc-gt-caption]');
  const pointDatasetNames = {
    default: 'Argoverse',
    waymo: 'Waymo',
    nuscenes: 'nuScenes',
    ddad: 'DDAD',
    openscenes: 'OpenScenes'
  };
  const groundTruthImages = {
    default: [
      'frame_000097_ring_front_center.jpg', 'frame_000097_ring_front_left.jpg',
      'frame_000097_ring_front_right.jpg', 'frame_000097_ring_rear_left.jpg',
      'frame_000097_ring_rear_right.jpg', 'frame_000097_ring_side_left.jpg',
      'frame_000097_ring_side_right.jpg'
    ],
    waymo: [
      'frame_000000_FRONT.jpg', 'frame_000000_FRONT_LEFT.jpg',
      'frame_000000_FRONT_RIGHT.jpg', 'frame_000000_SIDE_LEFT.jpg',
      'frame_000000_SIDE_RIGHT.jpg'
    ],
    nuscenes: [
      'frame_000024_CAM_BACK.jpg', 'frame_000024_CAM_BACK_LEFT.jpg',
      'frame_000024_CAM_BACK_RIGHT.jpg', 'frame_000024_CAM_FRONT.jpg',
      'frame_000024_CAM_FRONT_LEFT.jpg', 'frame_000024_CAM_FRONT_RIGHT.jpg'
    ],
    ddad: [
      'frame_000057_CAMERA_01.jpg', 'frame_000057_CAMERA_05.jpg',
      'frame_000057_CAMERA_06.jpg', 'frame_000057_CAMERA_07.jpg',
      'frame_000057_CAMERA_08.jpg', 'frame_000057_CAMERA_09.jpg'
    ],
    openscenes: [
      'frame_000000_CAM_B0.jpg', 'frame_000000_CAM_F0.jpg',
      'frame_000000_CAM_L0.jpg', 'frame_000000_CAM_L1.jpg',
      'frame_000000_CAM_L2.jpg', 'frame_000000_CAM_R0.jpg',
      'frame_000000_CAM_R1.jpg', 'frame_000000_CAM_R2.jpg'
    ]
  };
  function renderGroundTruthImages(pointCase) {
    if (!pointGroundTruth) return;
    const images = groundTruthImages[pointCase] || groundTruthImages.default;
    pointGroundTruth.replaceChildren();
    images.forEach(function (filename) {
      const imagePath = 'assets/point/' + pointCase + '/gt_images/' + filename;
      const figure = document.createElement('figure');
      figure.className = 'pc-gt-image';
      const image = document.createElement('img');
      image.src = imagePath;
      image.alt = pointCase + ' ground-truth camera view ' + filename.replace(/^frame_[^_]+_/, '').replace(/\.jpg$/, '');
      const caption = document.createElement('figcaption');
      caption.textContent = filename.replace(/^frame_[^_]+_/, '').replace(/\.jpg$/, '').replaceAll('_', ' ');
      figure.append(image, caption);
      pointGroundTruth.appendChild(figure);
    });
    if (pointGroundTruthCaption) {
      const caseButton = document.querySelector('[data-point-case="' + pointCase + '"]');
      const caseLabel = caseButton ? 'Case ' + caseButton.textContent : pointCase;
      pointGroundTruthCaption.textContent = (pointDatasetNames[pointCase] || pointCase) + ' · ' + caseLabel + ' · 8-frame temporal window';
    }
  }
  renderGroundTruthImages('default');
  const pointViewerReady = window.driveweavePointViewerReady || Promise.reject(new Error('Point-cloud viewer is unavailable'));
  let pointViewerModule;
  let activePointCase = 'default';
  async function loadPointViewers(pointCase) {
    pointViewerModule = pointViewerModule || await pointViewerReady;
    await Promise.all(Array.from(pointViewers).map(function (viewer) {
      const path = 'assets/point/' + pointCase + '/' + viewer.dataset.pointMethod + '.ply';
      return pointViewerModule.load(viewer, path);
    }));
  }
  loadPointViewers('default').catch(function (error) {
    console.error('Unable to load point-cloud viewers', error);
  });
  pointCaseButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      if (button.classList.contains('is-active')) return;
      pointCaseButtons.forEach(function (item) {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      activePointCase = button.dataset.pointCase;
      renderGroundTruthImages(button.dataset.pointCase);
      loadPointViewers(button.dataset.pointCase).catch(function (error) {
        console.error('Unable to load point-cloud viewers', error);
      });
    });
  });

  const pointcloudDialog = document.querySelector('[data-pointcloud-dialog]');
  const pointcloudDialogViewer = document.querySelector('[data-pointcloud-dialog-viewer]');
  const pointcloudDialogTitle = document.querySelector('[data-pointcloud-dialog-title]');
  const pointcloudDialogClose = document.querySelector('[data-pointcloud-dialog-close]');
  document.querySelectorAll('[data-point-expand]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!pointcloudDialog || !pointcloudDialogViewer || !pointViewerReady) return;
      const method = button.dataset.pointExpand;
      const title = button.closest('.pc-window').querySelector('figcaption span').textContent;
      const path = 'assets/point/' + activePointCase + '/' + method + '.ply';
      pointcloudDialogTitle.textContent = title + ' · Case ' + (Array.from(pointCaseButtons).findIndex(function (item) {
        return item.dataset.pointCase === activePointCase;
      }) + 1);
      pointcloudDialog.showModal();
      pointViewerReady.then(function (module) {
        pointViewerModule = module;
        return module.load(pointcloudDialogViewer, path);
      }).catch(function (error) {
        console.error('Unable to load expanded point-cloud viewer', error);
      });
    });
  });
  if (pointcloudDialogClose) pointcloudDialogClose.addEventListener('click', function () { pointcloudDialog.close(); });
  if (pointcloudDialog) pointcloudDialog.addEventListener('click', function (event) {
    if (event.target === pointcloudDialog) pointcloudDialog.close();
  });

  const image = document.querySelector('[data-gallery-image]');
  const title = document.querySelector('[data-gallery-title]');
  const caption = document.querySelector('[data-gallery-caption]');
  const galleryToolbarTitle = document.querySelector('[data-gallery-toolbar-title]');
  const galleryTabs = document.querySelector('.gallery-tabs');
  const quantitativeFigures = [
    {
      label: 'Metric point clouds',
      image: 'assets/visual_results/point_metric.jpg',
      title: 'Metric point cloud reconstruction',
      caption: 'Surround-view observations are aggregated into a metrically grounded 3D space, maintaining inter-object distances and cross-view alignment.'
    },
    {
      label: 'Metric depth',
      image: 'assets/visual_results/depth_metric.jpg',
      title: 'Metric depth estimation',
      caption: 'DriveWeave preserves metric scale and sharper depth transitions around vehicles, roadside poles, building contours, and distant scene regions across diverse driving scenes.'
    },
    {
      label: 'Ego-motion',
      image: 'assets/visual_results/ego_motion.jpg',
      title: '6-DoF ego-motion scalability and drift',
      caption: 'Across turning, straight-driving, and long-horizon sequences, DriveWeave remains aligned with ground truth without the progressive drift observed in competing methods.'
    },
    {
      label: 'Gaussian rendering',
      image: 'assets/visual_results/gs_visual.jpg',
      title: 'Cross-view Gaussian rendering',
      caption: 'Feed-forward Gaussian reconstruction retains stable colors, global illumination, and fine structures such as distant vehicles, pedestrians, signs, and roadside elements.'
    },
    {
      label: 'Novel-view stability',
      image: 'assets/visual_results/gs_stable.jpg',
      title: 'Novel-view robustness under viewpoint perturbation',
      caption: 'Under camera yaw perturbations from −20° to +20°, DriveWeave produces smoother view transitions with less ghosting, blurring, and geometric stretching.'
    },
    {
      label: 'Long-horizon reconstruction',
      image: 'assets/visual_results/long_rec_0.jpg',
      title: 'Long-horizon point-map reconstruction',
      caption: 'DriveWeave reconstructs extended driving sequences while preserving a coherent scene layout over long temporal horizons.',
      sequence: true
    }
  ];
  if (galleryTabs) {
    const existingTabs = galleryTabs.querySelectorAll('.gallery-tab');
    quantitativeFigures.forEach(function (figure, index) {
      const tab = existingTabs[index] || document.createElement('button');
      if (!existingTabs[index]) {
        tab.className = 'gallery-tab';
        tab.type = 'button';
        galleryTabs.appendChild(tab);
      }
      tab.textContent = figure.label;
      tab.dataset.image = figure.image;
      tab.dataset.title = figure.title;
      tab.dataset.caption = figure.caption;
      tab.dataset.sequence = figure.sequence ? 'true' : 'false';
      tab.setAttribute('aria-label', figure.title);
    });
    galleryTabs.querySelectorAll('.gallery-tab').forEach(function (tab, index) {
      if (index >= quantitativeFigures.length) tab.remove();
    });
  }
  const galleryViewer = document.querySelector('.gallery-viewer');
  const longHorizonImages = [
    'assets/visual_results/long_rec_0.jpg',
    'assets/visual_results/long_rec_1.jpg',
    'assets/visual_results/long_rec_2.jpg',
    'assets/visual_results/long_rec_3.jpg'
  ];
  let longHorizonIndex = 0;
  const longHorizonControls = document.createElement('div');
  longHorizonControls.className = 'long-horizon-controls';
  longHorizonControls.hidden = true;
  longHorizonControls.innerHTML = '<button type="button" class="long-horizon-prev" data-long-horizon-prev aria-label="Previous long-horizon reconstruction">←</button><button type="button" class="long-horizon-next" data-long-horizon-next aria-label="Next long-horizon reconstruction">→</button>';
  if (galleryViewer) galleryViewer.insertBefore(longHorizonControls, galleryViewer.querySelector('figcaption'));
  function updateLongHorizonImage(step) {
    longHorizonIndex = (longHorizonIndex + step + longHorizonImages.length) % longHorizonImages.length;
    image.src = longHorizonImages[longHorizonIndex];
    image.alt = 'Long-horizon reconstructed point map ' + String(longHorizonIndex + 1);
  }
  longHorizonControls.querySelector('[data-long-horizon-prev]').addEventListener('click', function () { updateLongHorizonImage(-1); });
  longHorizonControls.querySelector('[data-long-horizon-next]').addEventListener('click', function () { updateLongHorizonImage(1); });
  document.querySelectorAll('.gallery-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.gallery-tab').forEach(function (item) {
        item.classList.remove('is-active');
        item.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      image.src = tab.dataset.image;
      image.alt = tab.dataset.title;
      title.textContent = tab.dataset.title;
      caption.textContent = tab.dataset.caption;
      if (galleryToolbarTitle) galleryToolbarTitle.textContent = tab.dataset.title;
      longHorizonControls.hidden = tab.dataset.sequence !== 'true';
      if (tab.dataset.sequence === 'true') {
        longHorizonIndex = 0;
      }
    });
  });
  const initialGalleryTab = document.querySelector('.gallery-tab.is-active');
  if (initialGalleryTab) initialGalleryTab.click();

  document.querySelectorAll('.result-mode').forEach(function (tab) {
    tab.addEventListener('click', function () {
      const mode = tab.dataset.resultMode;
      document.querySelectorAll('.result-mode').forEach(function (item) {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.result-panel').forEach(function (panel) {
        panel.classList.toggle('is-active', panel.dataset.resultPanel === mode);
      });
    });
  });

  document.querySelectorAll('.table-experiment-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      const experiment = tab.dataset.tableExperiment;
      document.querySelectorAll('.table-experiment-tab').forEach(function (item) {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.table-experiment-panel').forEach(function (panel) {
        panel.classList.toggle('is-active', panel.dataset.tablePanel === experiment);
      });
    });
  });

  const dialog = document.querySelector('[data-image-dialog]');
  const zoom = document.querySelector('[data-zoom]');
  const galleryZoom = document.querySelector('[data-gallery-zoom]');
  if (dialog) {
    const viewport = dialog.querySelector('.image-viewport');
    const dialogImage = viewport.querySelector('img');
    const zoomIn = dialog.querySelector('[data-image-zoom-in]');
    const zoomOut = dialog.querySelector('[data-image-zoom-out]');
    const reset = dialog.querySelector('[data-image-reset]');
    const fullscreen = dialog.querySelector('[data-image-fullscreen]');
    let scale = 1;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    function setScale(nextScale) {
      scale = Math.max(1, Math.min(6, nextScale));
      dialogImage.style.width = `${scale * 100}%`;
      dialogImage.classList.toggle('is-zoomed', scale > 1);
    }
    function openFigure(src, alt) {
      dialogImage.src = src;
      dialogImage.alt = alt;
      setScale(1);
      dialog.showModal();
      viewport.scrollTo(0, 0);
    }
    zoomIn.addEventListener('click', function () { setScale(scale + 0.5); });
    zoomOut.addEventListener('click', function () { setScale(scale - 0.5); });
    reset.addEventListener('click', function () { setScale(1); viewport.scrollTo(0, 0); });
    fullscreen.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else dialog.requestFullscreen?.();
    });
    viewport.addEventListener('wheel', function (event) {
      event.preventDefault();
      setScale(scale + (event.deltaY < 0 ? 0.25 : -0.25));
    }, { passive: false });
    viewport.addEventListener('pointerdown', function (event) {
      if (scale <= 1) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      startScrollLeft = viewport.scrollLeft;
      startScrollTop = viewport.scrollTop;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
    });
    viewport.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      viewport.scrollLeft = startScrollLeft - event.clientX + startX;
      viewport.scrollTop = startScrollTop - event.clientY + startY;
    });
    viewport.addEventListener('pointerup', function () { dragging = false; viewport.classList.remove('is-dragging'); });
    dialogImage.addEventListener('dblclick', function () { setScale(scale > 1 ? 1 : 2); });
    if (zoom) zoom.addEventListener('click', function () {
      openFigure(zoom.dataset.zoom, zoom.closest('figure').querySelector('img').alt);
    });
    if (galleryZoom) galleryZoom.addEventListener('click', function () {
      openFigure(image.src, image.alt);
    });
    dialog.querySelector('[data-close-dialog]').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  }

  const copy = document.querySelector('.copy-button');
  if (copy) {
    copy.addEventListener('click', async function () {
      const target = document.getElementById(copy.dataset.copyTarget);
      try {
        await navigator.clipboard.writeText(target.innerText);
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy BibTeX'; }, 1400);
      } catch (_) {
        copy.textContent = 'Select and copy';
      }
    });
  }
}());
