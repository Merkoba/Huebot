#!/usr/bin/env bash
cd "$(dirname "$0")/.." || exit 1
npm run --silent fix -- src/*.js
