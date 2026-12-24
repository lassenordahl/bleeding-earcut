# Changelog

## 0.2.0

The API and the triangles are the same as in 0.1.0. Tested with Blood 0.0.19, 0.0.21 and 0.0.22.

- The repository is built with Blood 0.0.22, pinned in `workspace.blood`. Projects that use the
  package choose their own version.
- `LICENSE` contains only the MIT license, so that GitHub and package directories recognize it. The
  license of Mapbox's earcut moved to `NOTICE`.
- CI installs the package in an empty project and checks it with the newest Blood, on every push and
  once a week.

## 0.1.0

First release: a port of [Mapbox's earcut](https://github.com/mapbox/earcut) 3.3.0. Tested with Blood 0.0.19.

- `triangulate`, and `triangulate_with` for any layout of points or `f64`
- `triangulate_3d`, for planar polygons in 3D
- `extrude`, for solids, and `facing`
- `flatten`, for lists of rings
- `Options.refine`, for Delaunay refinement, and `Options.conforming`, to keep collinear points
- `Cutter`, which reuses its memory, and `Cutter.deviation`
