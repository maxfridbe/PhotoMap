#!/bin/bash
set -e

echo "Building PhotoMap..."
dotnet build

echo ""
echo "Build successful!"
echo "To run the application, execute: ./run.sh"
echo "Or use: dotnet run"
