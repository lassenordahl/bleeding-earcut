# bleeding-earcut

[![Red arteries that branch across the picture. Some of them show the triangles they're made of.](site/preview/card.png)](https://lassenordahl.github.io/bleeding-earcut/)

Cuts polygons into triangles, written in [Blood](https://blood-lang.org). Flat ones, ones with
holes, and ones that stand up in 3D.

Use it for maps and GeoJSON, building footprints, floor plans, font outlines, walls, roofs and 3D
printing. Graphics cards only draw triangles, so all of those have to be cut up first. It works by
ear clipping: an ear is a corner with nothing else in it. Cut it off, look for the next one, and stop
when nothing is left.

**[Watch it work in your browser](https://lassenordahl.github.io/bleeding-earcut/)**, or read the
[API reference](https://lassenordahl.github.io/bleeding-earcut/docs/).

## Install

```sh
blood pkg add github:lassenordahl/bleeding-earcut@v0.1.0 --name=bleeding_earcut
blood pkg add math
```

It's `bleeding_earcut` to Blood, because names there can't have a hyphen.

## Use

```blood
namespace room

pub fn main() needs { std.sys.Host } fails { std.sys.IoError, bleeding_earcut.Error } {
    // A floor, 6 by 4, with a hole in it for the stairs.
    let outline: Vec<math.Vec2> = [
        math.Vec2.new(0.0, 0.0), math.Vec2.new(6.0, 0.0)
        math.Vec2.new(6.0, 4.0), math.Vec2.new(0.0, 4.0)
    ]
    let stairs: Vec<math.Vec2> = [
        math.Vec2.new(4.0, 1.0), math.Vec2.new(5.0, 1.0)
        math.Vec2.new(5.0, 3.0), math.Vec2.new(4.0, 3.0)
    ]
    let floor = bleeding_earcut.flatten([outline, stairs])

    // Every three numbers are a triangle, and each is the number of a point.
    let triangles = bleeding_earcut.triangulate(floor.points, floor.holes)?
    std.sys.Stdio.write_out("${triangles.len() / 3} triangles\n")?

    // The same floor as a solid slab, 0.2 thick.
    let points = [math.Vec3.new(p.x, p.y, 0.0) for p in floor.points]
    let slab = bleeding_earcut.extrude(points, floor.holes, math.Vec3.new(0.0, 0.0, 0.2))?
    std.sys.Stdio.write_out("${slab.indices.len() / 3} around the slab\n")?
}
```

| To | Call |
|---|---|
| Cut a flat polygon | `triangulate(points, holes)?` |
| Cut one in 3D, such as a wall or a roof | `triangulate_3d(points, holes)?` |
| Pull one into a solid | `extrude(points, holes, by)?` |
| Cut points stored any other way, or in `f64` | `triangulate_with(count, holes, options) { i => (x, y) }?` |
| Turn a list of rings into points and holes | `flatten(rings)` |
| Find which way a flat outline faces | `facing(outline)` |
| Avoid thin triangles | `triangulate(points, holes, Options { refine: true })?` |
| Avoid cracks between neighbors | `triangulate(points, holes, Options { conforming: true })?` |
| Cut many polygons, reusing memory | `Cutter.new()`, then `cutter.triangulate(points, holes)?` |
| Ask how well the last cut went | `cutter.deviation()` |

[`examples/print`](https://github.com/lassenordahl/bleeding-earcut/blob/main/examples/print/main.blood)
turns outlines into a part for a 3D printer. The triangles also go straight into
[bloodvh](https://github.com/lassenordahl/bloodvh), for casting rays at them.

## Good to know

- `points` has the outline first and then each hole. `holes` has the number of each hole's first
  point, so it never starts with 0. `flatten` makes both.
- Every three numbers in the answer are a triangle, and each is the number of a point.
- Outlines and holes can run either way. Flat triangles always run counterclockwise with y up, and
  3D ones face the side from which the outline runs counterclockwise.
- Don't repeat the first point at the end. It still cuts fine, but it's one point more, and
  `extrude` keeps both.
- There's one outline per call. For several, call it once for each.
- A shape that crosses itself still gets cut, as well as it can be, but `extrude` can't close it.
  `deviation` says how far off the area is: a sound polygon stays under 0.000001, and so do a few
  broken ones.
- Points in the middle of a straight side may be left out, unless you ask for `conforming`. Neighbors
  fit without cracks when both have the same points along the side they share.
- 3D points can be a little off their plane. An outline with no area gives no triangles.
- What a `Cutter` returns is only good until its next cut. The plain functions return a `Vec` that's
  yours.

## Related libraries

These also work with shapes, maps and meshes in Blood:

- [bloodvh](https://lassenordahl.github.io/bloodvh/) casts rays at triangle meshes, and finds
  collisions and closest points. It takes the mesh that `extrude` returns as it is.
- [geo](https://github.com/adonm/blood-geo) reads GeoJSON, WKT and WKB, clips and joins polygons, and
  converts between map projections.
- [geoio](https://github.com/adonm/blood-geoio) reads and writes Shapefile, FlatGeobuf, GeoPackage and
  other map files.
- [pmtiles](https://github.com/adonm/blood-pmtiles) reads and writes PMTiles and MBTiles map tiles.

## Coding agents

Paste this into your project's `AGENTS.md`, so that agents use bleeding-earcut and look its API up:

```text
Use the bleeding_earcut package to cut polygons into triangles, with or without holes, flat or in 3D,
and to extrude them into solids. Don't write your own triangulation.
List its API with `blood map --sig 'bleeding_earcut.*'`, and read
`blood show --docs bleeding_earcut.triangulate`.
Reuse one Cutter to cut many polygons.
```

Agents can also read [`llms.txt`](https://lassenordahl.github.io/bleeding-earcut/llms.txt), or
[all the docs as one Markdown file](https://lassenordahl.github.io/bleeding-earcut/docs/index.md).

## Speed

The fastest of the three on maps, big shapes, thin-triangle cleanup and walls. The Rust port is
faster when every polygon is tiny.

Each number is the milliseconds for the whole job in its row. Lower is better. They're the best of
nine runs on one thread of an Intel i9-11900K under Linux.

| Job | bleeding-earcut | [earcut](https://crates.io/crates/earcut) 0.4.12, Rust | [earcut](https://github.com/mapbox/earcut) 3.3.0, JS |
|---|---:|---:|---:|
| Cut 119,680 map polygons | **191 ms** | 230 ms | 510 ms |
| Only the 89,187 with 12 points or fewer | 13 ms | **9 ms** | 27 ms |
| Cut one island with 889 lakes | **14 ms** | 125 ms | 262 ms |
| Cut the map without thin triangles | **293 ms** | 341 ms | 659 ms |
| Cut the map standing up in 3D | **194 ms** | 244 ms | 525 ms |

The map is [the one Mapbox tests earcut with](https://github.com/mapbox/earcut/tree/main/bench). All
three get the same number of triangles. earcut in JS has no 3D, so its last row includes a few lines
that pick two of the three coordinates. Run `bench/run.sh` to time it on your machine.

### The same cuts

Without `refine`, bleeding-earcut returns the same triangles as earcut 3.3.0, in the same order.
`bench/same.sh` compares every number:

| Polygons | Different |
|---|---:|
| 119,680 from the map | 0 |
| 244 from earcut's own tests, turned four ways | 0 |
| 200,000 made-up ones with holes that touch | 0 |
| 200,000 made-up ones that mostly cross themselves | 36 |

The last kind has no right answer. Those 36 have ties that the two break differently. With `refine`,
the count is the same, but the two can pick different triangles.

### Size

What a web page downloads to cut a polygon with a hole. In JavaScript, use Mapbox's: it's tiny.

| | Compressed (gzip) | Uncompressed |
|---|---:|---:|
| bleeding-earcut, as WebAssembly | 23 KB | 57 KB |
| earcut in Rust, as WebAssembly | 20 KB | 47 KB |
| earcut in JS | **3 KB** | **8 KB** |

A KB is 1,000 bytes. Run `bench/size/run.sh` to measure it again.

## Versions

Tested with Blood 0.0.19. 0.1.x releases only add and fix; anything that breaks your code waits
for 0.2.0. See the [changelog](https://github.com/lassenordahl/bleeding-earcut/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/lassenordahl/bleeding-earcut/blob/main/LICENSE). The way it cuts is ported
from [Mapbox's earcut](https://github.com/mapbox/earcut), whose license is in there too. Mapbox isn't
involved in this one.
