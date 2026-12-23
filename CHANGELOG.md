# Changelog

## 0.2.0

- Renamed from bleeding-earcut to blood-earcut. In code, `bleeding_earcut` is now `blood_earcut`.
  Nothing else changed.

## 0.1.0

The first release, tested with Blood 0.0.19.

- `triangulate`, and `triangulate_with` for any layout of points or `f64`
- `triangulate_3d`, for polygons anywhere in 3D
- `extrude`, for solids, and `facing`
- `flatten`, for lists of rings
- `Options.refine`, for fewer thin triangles, and `Options.conforming`, for no cracks
- `Cutter`, which reuses its memory, and `Cutter.deviation`
