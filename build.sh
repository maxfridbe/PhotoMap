#!/bin/bash
set -e

echo "Compiling TypeScript..."
tsc

# Move Service Worker to root for proper scope
if [ -f "wwwroot/js/sw.js" ]; then
    mv wwwroot/js/sw.js wwwroot/sw.js
fi

# Ensure map is in wwwroot for static hosting
cp map.mbtiles wwwroot/map.mbtiles

echo "Building PhotoMap .NET project..."
dotnet build

echo ""
echo "Build successful!"
echo "To run the application, execute: ./run.sh"
echo "Or use: dotnet run"
