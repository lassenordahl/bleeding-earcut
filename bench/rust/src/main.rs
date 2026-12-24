use earcut::{Earcut, Refiner, utils3d::project3d_to_2d};
use std::time::Instant;

struct Shape {
    points: Vec<[f32; 2]>,
    holes: Vec<u32>,
}

fn words(name: &str) -> Vec<[u8; 4]> {
    let path = format!("{}/../data/{name}", env!("CARGO_MANIFEST_DIR"));
    std::fs::read(path).unwrap().chunks_exact(4).map(|b| b.try_into().unwrap()).collect()
}

fn read(name: &str) -> Vec<Shape> {
    let points: Vec<f32> = words(&format!("{name}.f32")).into_iter().map(f32::from_le_bytes).collect();
    let table: Vec<u32> = words(&format!("{name}.u32")).into_iter().map(u32::from_le_bytes).collect();
    let (mut points, mut at) = (points.chunks_exact(2).map(|p| [p[0], p[1]]), 1);
    (0..table[0]).map(|_| {
        let (count, holes) = (table[at] as usize, table[at + 1] as usize);
        at += 2 + holes;
        Shape { points: points.by_ref().take(count).collect(), holes: table[at - holes..at].to_vec() }
    }).collect()
}

fn report(what: &str, set: &[Shape], mut cut: impl FnMut(&Shape, &mut Vec<u32>)) {
    let (mut out, mut checksum, mut ms, mut triangles) = (Vec::new(), 0u32, f64::INFINITY, 0);
    for shape in set {
        cut(shape, &mut out);
        for (i, p) in out.iter().enumerate() { checksum = checksum.wrapping_add(p.wrapping_mul(i as u32 + 1)); }
    }
    for _ in 0..9 {
        let t = Instant::now();
        triangles = 0;
        for shape in set {
            cut(shape, &mut out);
            triangles += out.len() / 3;
        }
        ms = ms.min(t.elapsed().as_secs_f64() * 1e3);
    }
    println!(r#"{{"library":"earcut (Rust)","what":"{what}","ms":{ms:.2},"triangles":{triangles},"checksum":{checksum}}}"#);
}

fn main() {
    // f64 is what it needs for the same answers as the others, from the same f32 points.
    let mut earcut: Earcut<f64> = Earcut::new();
    let mut refiner = Refiner::new();
    let map = read("map");
    let small = read("small");
    let lakes = read("lakes");
    report("map", &map, |s, out| earcut.earcut(s.points.iter().map(|p| p.map(f64::from)), &s.holes, out));
    report("small", &small, |s, out| earcut.earcut(s.points.iter().map(|p| p.map(f64::from)), &s.holes, out));
    report("lakes", &lakes, |s, out| earcut.earcut(s.points.iter().map(|p| p.map(f64::from)), &s.holes, out));
    let mut points: Vec<[f64; 2]> = Vec::new();
    report("refine", &map, |s, out| {
        points.clear();
        points.extend(s.points.iter().map(|p| p.map(f64::from)));
        earcut.earcut(points.iter().copied(), &s.holes, out);
        refiner.refine(out, &points);
    });
    // The same map, standing up.
    let wall: Vec<(Vec<[f64; 3]>, &Shape)> = map.iter().map(|s| (s.points.iter().map(|p| [f64::from(p[0]), 0.0, f64::from(p[1])]).collect(), s)).collect();
    let mut at = 0;
    report("standing", &map, |_, out| {
        let (points3, shape) = &wall[at % wall.len()];
        at += 1;
        let outline = shape.holes.first().map_or(points3.len(), |h| *h as usize);
        points.clear();
        out.clear();
        if project3d_to_2d(points3, outline, &mut points) { earcut.earcut(points.iter().copied(), &shape.holes, out); }
    });
}
