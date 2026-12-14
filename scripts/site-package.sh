#!/bin/sh
# Give the docs an installable build from exactly the revision they describe.
set -eu
cd "$(dirname "$0")/../packages/flair"
out=../../site/dist
mkdir -p "$out"
archive=$(npm pack --silent --pack-destination "$out")
mv "$out/$archive" "$out/flair.tgz"
cp llms.txt "$out/llms.txt"
