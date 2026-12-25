npx esbuild "${1:-src/main.js}" --bundle --minify --format=esm --target=es2022 --outfile="dist/$(basename ${1:-src/main.js})" --log-level=warning
