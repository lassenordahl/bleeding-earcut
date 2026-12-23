//! The same program as `bench/size/blood`, with the earcut crate.
use earcut::Earcut;

#[unsafe(no_mangle)]
pub extern "C" fn query(corners: u32) -> f32 {
    let mut points: Vec<[f32; 2]> = Vec::new();
    for i in 0..corners { points.push([i as f32, (i % 2) as f32]); }
    for i in 0..corners { points.push([(corners - 1 - i) as f32, 10.0 - (i % 2) as f32]); }
    points.extend([[1.0, 4.0], [1.0, 6.0], [2.0, 6.0], [2.0, 4.0]]);
    let mut triangles: Vec<u32> = Vec::new();
    Earcut::new().earcut(points.iter().copied(), &[corners * 2], &mut triangles);
    let mut twice = 0.0;
    for t in triangles.chunks_exact(3) {
        let [a, b, c] = [points[t[0] as usize], points[t[1] as usize], points[t[2] as usize]];
        twice += ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])).abs();
    }
    twice / 2.0
}
