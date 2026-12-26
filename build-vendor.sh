#!/bin/bash
# Rebuilds vendor/three.module.min.js with only the parts this page uses.
# usage: build-vendor.sh <three/build/three.module.js> <esbuild>
cd "$(dirname "$0")"
names=$( (grep -oE "\bT\.[A-Za-z0-9]+" main.js | sed 's/T\.//'; for f in $(ls vendor/addons/*.js 2>/dev/null); do sed -n '/^import {/,/} from/p' $f | grep -oE "[A-Z][A-Za-z0-9]+"; done) | sort -u | paste -sd, -)
echo "export {$names} from '$1'" | "$2" --bundle --minify --format=esm --legal-comments=inline --resolve-extensions=.js --outfile=vendor/three.module.min.js
