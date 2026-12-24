# Plan

0.1.0 is a full port of Mapbox's earcut 3.3.0, plus 3D polygons, extrusion and the `conforming`
option.

## Next, without breaking 0.2

- Try it with coding agents: give them a few small tasks with and without the README, check the
  results with hidden tests, and fix whatever they get wrong.
- Catch up with the Rust port on polygons of a dozen points or fewer. Tried for 0.2.0: returning a
  triangle as it is, and testing up to 8 blockers one at a time instead of in fours. With a plain
  `--release`, that took 7% off the small polygons but added 4% to the whole map, so time both.
- Cut many polygons on several threads, with one `Cutter` each.
- Make the WebAssembly smaller.
- Holes that aren't sorted into polygons yet: work out which outline each ring belongs to.
- Lines with a width, cut into triangles.

## Not planned

Joining, subtracting and offsetting polygons.
