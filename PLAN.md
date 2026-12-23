# Plan

0.2.0 has everything Mapbox's earcut has, with the same triangles, plus 3D, solids and cuts without
cracks. It comes with benchmarks, docs and a site that shows each step.

## Next, without breaking 0.2

- Try it with coding agents: give them a few small tasks with and without the README, check the
  results with hidden tests, and fix whatever they get wrong.
- Catch up with the Rust port on polygons of a dozen points or fewer.
- Cut many polygons on several threads, with one `Cutter` each.
- Make the WebAssembly smaller.
- Holes that aren't sorted into polygons yet: work out which outline each ring belongs to.
- Lines with a width, cut into triangles.

## Not planned

Joining, subtracting and offsetting polygons. That's a library of its own.
