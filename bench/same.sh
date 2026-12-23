#!/bin/sh
# Checks that bleeding-earcut and Mapbox's earcut cut every polygon into the same triangles, number for
# number: the whole map, earcut's own tests, a lot of shapes with touching holes, and a lot of messy ones. Needs Blood, Clang and Node.
set -eu
cd "$(dirname "$0")/.."
mkdir -p bench/bin
node bench/data.mjs "${1:-200000}"
blood build bench.main --release --opt=3 --lto=full -o bench/bin/bleeding-earcut
(cd bench/js && npm ci --silent)
./bench/bin/bleeding-earcut save map lakes tests cells messy
node bench/js/same.mjs map lakes tests cells messy
