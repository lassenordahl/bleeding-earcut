#!/bin/sh
# Times bleeding-earcut and both earcuts on the same polygons, and prints a table.
# Needs Blood, Clang, Rust and Node. Run it on a quiet machine, from anywhere.
set -eu
cd "$(dirname "$0")/.."
mkdir -p bench/bin
node bench/data.mjs
blood build bench.main --release --opt=3 --lto=full -o bench/bin/bleeding-earcut
(cd bench/js && npm ci --silent)
# Blood builds for x86-64-v3, so Rust does too.
[ "$(uname -m)" = x86_64 ] && export RUSTFLAGS="${RUSTFLAGS:-} -C target-cpu=x86-64-v3"
(cd bench/rust && cargo build --release --quiet)
{
  ./bench/bin/bleeding-earcut
  ./bench/rust/target/release/bench
  node bench/js/bench.mjs
} | tee bench/results.jsonl | node bench/table.mjs
