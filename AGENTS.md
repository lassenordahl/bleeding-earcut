# Working on blood-earcut

A Blood port of [Mapbox's earcut](https://github.com/mapbox/earcut).

The name is always lowercase: blood-earcut. In code, and as a package,
it's `blood_earcut`: Blood won't install a name with a hyphen.

| Where | What |
|---|---|
| `src/blood_earcut.blood` | The flat functions, `Cutter`, `Options` and `Error` |
| `src/solid.blood` | 3D: `triangulate_3d`, `extrude`, `facing` |
| `src/clip.blood` | Cutting ears, and what to do when there are none left |
| `src/holes.blood` | Joining holes to the outline |
| `src/blockers.blood` | The corners that can stop an ear, in a tree of boxes |
| `src/refine.blood` | Swapping edges for `Options.refine` |
| `src/ring.blood` | The linked list of corners, and plain geometry |
| `src/answers_tests.blood` | Hand-worked answers |
| `src/random_tests.blood` | Random shapes: every bit covered once, solids closed, nothing left to swap |
| `src/search_tests.blood` | The fast searches against looking at everything |
| `examples/room` | The program in the README, which must match it exactly |
| `examples/shapes` | The code on the site's front page, which copies it from here |
| `examples/shapes/docs_tests.blood` | Every example from the `///` comments, which the site's build insists on |
| `examples/print` | A whole program: a part for a 3D printer |
| `bench/run.sh` | Times it against earcut in JS and Rust, and writes `bench/results.jsonl`, which the site's bars come from |
| `bench/same.sh` | Compares every triangle with Mapbox's earcut |
| `site/` | The website: `site/build.sh` writes `site/dist` |
| `site/viewer` | The scenes. `network`, `stream`, `world` and `city` are the front page's, one file each. The rest are the docs' pictures: `shapes.blood` has their polygons, and `plan.blood` works out each step |
| `site/data` | The world map and Lower Manhattan, packed by `site/data/pack.mjs`, which says where they're from |
| `site/llms.txt` | What a coding agent reads to decide if blood-earcut fits. The build adds the install lines |
| `site/preview/render.mjs` | Redraws the link preview, the README's picture and the icons |

- Run `blood test` as you go, then `blood check && blood lint` once at the end.
- After changing anything in `src`, also run
  `blood test src/random_tests.blood src/search_tests.blood --seeds 400`, and `bench/same.sh`. Only
  the messy shapes may differ, and by about 30.
- The same triangles as Mapbox's earcut, in the same order, is a promise, except with `refine`. A faster way that changes
  one of them is a bug.
- Write docs and comments in plain technical English: standard terms (triangulate, index, hole,
  collinear), no metaphors, jokes or sales talk. Cite the source of anything ported, and of any data.
- Every public item has a `///` comment with its units, its edge cases and a short example. The
  website's docs are made from them, with a picture for some functions from
  `site/build/docs.blood`; a new file with public items goes in `sources` in `site/build/main.blood`.
- A test has to be able to catch a real bug: break the code on purpose and watch it fail.
- A `Cutter` that cuts the same polygon again must not allocate.
- 0.2.x only adds and fixes. A breaking change means 0.3.0.
- `workspace.blood` pins the version of Blood. To move to a new one, change it there and in
  `.github/workflows/ci.yml`, and run `blood pkg update`, because the lockfile is tied to it.
- To release: update `version` in `package.blood`, `CHANGELOG.md` and the README's install line,
  push, try that line in an empty project with the commit instead of the tag, and only then push a
  tag such as `v0.2.1`.
