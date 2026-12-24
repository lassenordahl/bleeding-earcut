# Changelog

## 0.1.0

First release: a port of [Mapbox's earcut](https://github.com/mapbox/earcut) 3.3.0. Tested with Blood 0.0.19.

- `triangulate`, and `triangulate_with` for any layout of points or `f64`
- `triangulate_3d`, for planar polygons in 3D
- `extrude`, for solids, and `facing`
- `flatten`, for lists of rings
- `Options.refine`, for Delaunay refinement, and `Options.conforming`, to keep collinear points
- `Cutter`, which reuses its memory, and `Cutter.deviation`
