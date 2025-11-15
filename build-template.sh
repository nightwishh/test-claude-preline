#!/bin/bash
# Script to build the React template and create dist/ folder
# Run this once to generate pre-built artifacts

cd "$(dirname "$0")"
PNPM="/Volumes/ExternalDrive/Projects/DiagramGPT/build-tools/node/bin/pnpm"

echo "Installing dependencies..."
$PNPM install

echo "Building template..."
$PNPM run build

echo "Build complete! Files in dist/:"
ls -lh dist/

echo ""
echo "✓ Template is ready with pre-built artifacts"
echo "  Commit the dist/ folder to git so new projects get instant previews"
