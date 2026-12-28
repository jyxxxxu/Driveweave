# DriveWeave — Project Page

Static project page for the paper **DriveWeave: Feed-Forward Dynamic Scene Geometry for Autonomous Driving**.

This repository contains only the project webpage: the landing page, figures, comparison videos, and the point-cloud assets rendered by the in-page viewer. The model code, checkpoints, and training pipeline are not part of this repository.

## Live site

Once GitHub Pages is enabled, the page is served from the repository root:

```
https://jyxxxxu.github.io/Driveweave/
```

## Layout

```
index.html                  landing page
styles.css                  page styles
app.js                      interactions, media switching, point-cloud case selection
pointcloud-viewer.js        Three.js PLY renderer
pointcloud.css              viewer styles
assets/paper/               teaser and architecture figures
assets/visual_results/      qualitative comparison images
assets/gs_video/browser/    playback-optimised comparison videos
assets/point/<dataset>/     per-scene PLY point clouds + first-frame images
.github/workflows/pages.yml GitHub Pages deployment workflow
```

## Point-cloud viewer

The viewer has no backend. It loads Three.js from a CDN and reads the committed PLY files directly.

Numbered buttons switch a complete comparison case: **01** default, **02** Waymo, **03** nuScenes, **04** DDAD, **05** OpenScenes. Each case loads four independent windows together — DriveWeave, DVGT, VGGT-Ω, and ground truth.

Point clouds are stored as `assets/point/<dataset>/<method>.ply`, with methods named `driveweave`, `dvgt`, `omega`, and `gt`. Original filenames and point coordinates are unchanged. All four viewers start centered on the first-frame ego origin `(0, 0, 0)` with a point size of `0.01`, Z-up, rear elevated view at camera `(-28, 0, 22.5)`, target `(0, 0, 1.5)`, 60-degree field of view. Reset view restores this pose.

Each window shows a staged 0% to 100% loading bar until the canvas and controls are ready. The indicator restarts when switching cases; the final 100% reflects viewer readiness rather than a raw byte-download percentage. If loading exceeds two minutes, a retry button appears.

## Deployment

There is no build step. `.github/workflows/pages.yml` uploads the repository contents as the Pages artifact and deploys them on every push to the default branch.

To (re)enable it: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## License and dataset notice

The page source is provided for reviewing this work. The point-cloud and image assets are derived from publicly available driving datasets (Waymo Open Dataset, nuScenes, DDAD, OpenScenes) and remain subject to the license and terms of use of their respective sources. Please review those terms before redistributing or reusing the extracted assets.
