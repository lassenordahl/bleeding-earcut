#!/bin/sh
# Builds the same tiny program with each library for the web, checks that they give the same
# answers, and writes their sizes to bench/sizes.jsonl. Needs Blood, Clang with wasm-ld, Rust with
# the wasm32-unknown-unknown target, and Node.
set -eu
cd "$(dirname "$0")/../.."
mkdir -p bench/bin
blood build size.query --emit cdylib --target wasm32-unknown-unknown --release --opt=s -o bench/bin/size-bleeding-earcut.wasm
(cd bench/size/rust && cargo build --release --quiet --target wasm32-unknown-unknown)
cp bench/size/rust/target/wasm32-unknown-unknown/release/size.wasm bench/bin/size-rust.wasm
(cd bench/js && npm ci --silent)
NODE_PATH=bench/js/node_modules bench/js/node_modules/.bin/esbuild bench/size/js.mjs --bundle --minify --format=esm --log-level=warning --outfile=bench/bin/size-js.mjs
node bench/size/measure.mjs | tee bench/sizes.jsonl
