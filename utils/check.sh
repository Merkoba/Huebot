#!/usr/bin/env bash
export NODE_OPTIONS="--no-warnings"
cd "$(dirname "$0")/.." || exit 1
npm run --silent lint -- $(git ls-files -- "*.js")
