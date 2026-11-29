#!/bin/bash

# Schritte und Reihenfolge identisch zu .github/workflows/deploy-production.yml
# halten (#349): früher injizierte dieser manuelle Weg zusätzlich Debug-Overlays
# (failsafe-banner, mobile-debug, loading-diagnostics) und force-cache-clear in
# den Produktions-Build, und rename-node-modules-assets fehlte.
set -euo pipefail

# Build the app
echo "Building app..."
NODE_ENV=production npx expo export --platform web --output-dir dist

# assets/node_modules umbenennen (geht beim gh-pages-Deploy sonst verloren)
echo "Renaming assets/node_modules..."
node scripts/rename-node-modules-assets.js

# Fix paths for GitHub Pages
echo "Fixing paths for GitHub Pages..."
node scripts/fix-paths.js

# Add service worker and cache busting
echo "Adding service worker and cache busting..."
node scripts/add-service-worker.js

# Generate PWA icons
echo "Generating PWA icons..."
node scripts/generate-icons.js

# Copy icons to dist
echo "Copying icons to dist..."
cp assets/icon-*.png dist/ || echo "No icons to copy"

# Add PWA meta tags (inkl. CSP) and .well-known
echo "Adding PWA meta tags and .well-known..."
node scripts/add-pwa-meta-tags.js

# Add PWA splash screen
echo "Adding PWA splash screen..."
node scripts/add-splash-screen.js

# SPA 404 fallback so GitHub Pages serves the app for deep links (Expo Router)
echo "Creating SPA 404 fallback..."
cp dist/index.html dist/404.html

# Create .nojekyll
touch dist/.nojekyll

# Deploy to gh-pages
echo "Deploying to GitHub Pages..."
npx gh-pages -d dist

echo "Deployment complete!"
