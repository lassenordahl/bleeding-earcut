# blood-earcut

[![The buildings of Lower Manhattan in red, seen from above and to the side.](site/preview/card.png)](https://lassenordahl.github.io/blood-earcut/)

A [Blood](https://blood-lang.org) port of [Mapbox's earcut](https://github.com/mapbox/earcut), a
polygon triangulation library.

Without `refine`, it returns the same triangles in the same order as earcut 3.3.0
([comparison](#output-compared-with-earcut)). The port adds:

- `triangulate_3d`: triangulates a planar polygon in 3D, such as a wall or a roof
- `extrude`: turns a polygon into a closed solid mesh
- `Options.conforming`: keeps collinear points, so adjacent polygons meet without T-junctions
- `Cutter`: reuses its memory between calls

[Demos](https://lassenordahl.github.io/blood-earcut/) · [API reference](https://lassenordahl.github.io/blood-earcut/docs/)

## Install

```sh
blood pkg add github:lassenordahl/blood-earcut@v0.1.0 --name=blood_earcut
blood pkg add math
```

The package is named `blood_earcut` because Blood package names can't contain hyphens.

## Use

```blood
namespace room

pub fn main() needs { std.sys.Host } fails { std.sys.IoError, blood_earcut.Error } {
    // A 6 by 4 floor with a rectangular hole for the stairs.
    let outline: Vec<math.Vec2> = [
        math.Vec2.new(0.0, 0.0), math.Vec2.new(6.0, 0.0)
        math.Vec2.new(6.0, 4.0), math.Vec2.new(0.0, 4.0)
    ]
    let stairs: Vec<math.Vec2> = [
        math.Vec2.new(4.0, 1.0), math.Vec2.new(5.0, 1.0)
        math.Vec2.new(5.0, 3.0), math.Vec2.new(4.0, 3.0)
    ]
    let floor = blood_earcut.flatten([outline, stairs])

    // Indices into `floor.points`, three per triangle.
    let triangles = blood_earcut.triangulate(floor.points, floor.holes)?
    std.sys.Stdio.write_out("${triangles.len() / 3} triangles\n")?

    // The same floor, extruded to a thickness of 0.2.
    let points = [math.Vec3.new(p.x, p.y, 0.0) for p in floor.points]
    let slab = blood_earcut.extrude(points, floor.holes, math.Vec3.new(0.0, 0.0, 0.2))?
    std.sys.Stdio.write_out("${slab.indices.len() / 3} triangles in the slab\n")?
}
```

| Task | Call |
|---|---|
| Triangulate a 2D polygon | `triangulate(points, holes)?` |
| Triangulate a planar polygon in 3D | `triangulate_3d(points, holes)?` |
| Extrude a polygon into a solid | `extrude(points, holes, by)?` |
| Triangulate points in another layout, or in `f64` | `triangulate_with(count, holes, options) { i => (x, y) }?` |
| Convert a list of rings to points and hole indices | `flatten(rings)` |
| Get the normal of an outline | `facing(outline)` |
| Refine to a Delaunay triangulation | `triangulate(points, holes, Options { refine: true })?` |
| Keep collinear points | `triangulate(points, holes, Options { conforming: true })?` |
| Triangulate many polygons with the same memory | `Cutter.new()`, then `cutter.triangulate(points, holes)?` |
| Get the area error of the last triangulation | `cutter.deviation()` |

[`examples/print`](https://github.com/lassenordahl/blood-earcut/blob/main/examples/print/main.blood)
extrudes a plate with screw holes and writes it as an STL file.

## Notes

- `points` contains the outline, followed by each hole. `holes` contains the index of each hole's
  first point. `flatten` builds both from a list of rings.
- The result is a list of indices into `points`, three per triangle.
- Rings can have either winding order. 2D triangles are always counterclockwise with y up. 3D
  triangles face the side from which the outline is counterclockwise.
- Don't repeat the first point at the end of a ring. `triangulate` accepts it, but `extrude` keeps
  both copies.
- Each call takes one outline. Call it once per polygon for a multipolygon.
- Self-intersecting polygons are triangulated on a best-effort basis, as in Mapbox's earcut, and
  `extrude` can't return a closed mesh for them. `deviation` returns the relative area error. It is
  below 0.000001 for a valid polygon, but some invalid polygons are also below that.
- Collinear points may be left out of the triangles unless `conforming` is set. Adjacent polygons
  need the same points along their shared edge to meet without cracks.
- 3D points may be slightly off the plane. An outline with zero area returns no triangles.
- The slice returned by a `Cutter` is valid until its next call. The functions without a `Cutter`
  return a `Vec`.

## Coding agents

To have coding agents use this package, add this to your project's `AGENTS.md`:

```text
Use the blood_earcut package to triangulate polygons, with or without holes, in 2D or 3D, and to
extrude them into solids. Don't write your own triangulation.
List its API with `blood map --sig 'blood_earcut.*'`, and read
`blood show --docs blood_earcut.triangulate`.
Reuse one Cutter to triangulate many polygons.
```

There is also an [`llms.txt`](https://lassenordahl.github.io/blood-earcut/llms.txt), and
[the docs as one Markdown file](https://lassenordahl.github.io/blood-earcut/docs/index.md).

## Speed

Times in milliseconds; lower is better. Best of nine runs, single-threaded, on an Intel i9-11900K
under Linux.

| Job | blood-earcut | [earcut](https://crates.io/crates/earcut) 0.4.12, Rust | [earcut](https://github.com/mapbox/earcut) 3.3.0, JS |
|---|---:|---:|---:|
| 119,680 map polygons | **191** | 230 | 510 |
| The 89,187 of those with 12 points or fewer | 13 | **9** | 27 |
| One polygon with 889 holes | **14** | 125 | 262 |
| The map polygons, with Delaunay refinement | **293** | 341 | 659 |
| The map polygons, as vertical polygons in 3D | **194** | 244 | 525 |

The map polygons are from [Mapbox's own benchmark](https://github.com/mapbox/earcut/tree/main/bench).
All three libraries return the same number of triangles. earcut in JS has no 3D function, so its last
row includes a projection to 2D. `bench/run.sh` runs the benchmark.

### Output compared with earcut

`bench/same.sh` compares every index with the output of earcut 3.3.0, without `refine`:

| Polygons | Different |
|---|---:|
| 119,680 map polygons | 0 |
| 244: earcut's own tests, each in four rotations | 0 |
| 200,000 generated, with touching holes | 0 |
| 200,000 generated, mostly self-intersecting | 36 |

The 36 differences come from ties that the two libraries break differently. With `refine`, the
number of triangles is the same, but the triangles can differ.

## Credits

- [earcut](https://github.com/mapbox/earcut) by Mapbox ([ISC license](https://github.com/mapbox/earcut/blob/main/LICENSE)).
  Hole joining, ear clipping, the handling of self-intersections, Delaunay refinement, `flatten` and
  `deviation` are ported from it. For finding points inside an ear, this port uses a tree of bounding
  boxes instead of earcut's z-order curve.
- earcut is based on [FIST: Fast Industrial-Strength Triangulation of Polygons](https://www.cosy.sbg.ac.at/~held/projects/triang/triang.html)
  by Martin Held and [Triangulation by Ear Clipping](https://www.geometrictools.com/Documentation/TriangulationByEarClipping.pdf)
  by David Eberly.
- Demo data: country borders from [Natural Earth](https://www.naturalearthdata.com), and building
  footprints from [NYC Open Data](https://data.cityofnewyork.us/d/5zhs-2jue).

## Related libraries

- [bloodvh](https://lassenordahl.github.io/bloodvh/): raycasts, overlap tests and closest points on triangle meshes
- [geo](https://github.com/adonm/blood-geo): GeoJSON, WKT and WKB, polygon clipping and joining, map projections
- [geoio](https://github.com/adonm/blood-geoio): Shapefile, FlatGeobuf, GeoPackage and other map files
- [pmtiles](https://github.com/adonm/blood-pmtiles): PMTiles and MBTiles map tiles

## Versions

Tested with Blood 0.0.19. 0.1.x releases have no breaking changes. See the
[changelog](https://github.com/lassenordahl/blood-earcut/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/lassenordahl/blood-earcut/blob/main/LICENSE). The file also contains the
ISC license of [Mapbox's earcut](https://github.com/mapbox/earcut). This project is not affiliated
with Mapbox.
