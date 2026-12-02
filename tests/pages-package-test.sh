#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT INT TERM
site=$work/site
sh "$root/scripts/package-pages.sh" "$site"
test -f "$site/index.html"
test -f "$site/B1-1/css/style.css"
test -f "$site/B1-1/js/app.js"
test -f "$site/B1-1/images/profile-notes.svg"
test -f "$site/.nojekyll"
entries=$(find "$site" ! -path "$site" -prune -exec basename {} \; | LC_ALL=C sort)
test "$entries" = '.nojekyll
B1-1
index.html'
cmp "$root/coursework/B1-1/index.html" "$site/B1-1/index.html"
diff -r "$root/coursework/B1-1/css" "$site/B1-1/css"
diff -r "$root/coursework/B1-1/js" "$site/B1-1/js"
grep -q 'href="B1-1/"' "$site/index.html"
if grep -q 'href="B1-2/"' "$site/index.html"; then
  printf 'A B1-1-only package must not link to B1-2\n' >&2
  exit 1
fi
if sh "$root/scripts/package-pages.sh" "$site" >"$work/repeat.log" 2>&1; then
  printf 'Packaging must not overwrite an existing directory\n' >&2
  exit 1
fi
sh "$root/scripts/package-pages.sh" --help >/dev/null
dist=$work/dist
mkdir -p "$dist/assets"
printf '<html>synthetic built frontend</html>\n' >"$dist/index.html"
printf 'console.log("synthetic");\n' >"$dist/assets/app.js"
printf 'body { color: black; }\n' >"$dist/assets/app.css"
printf 'must not publish\n' >"$dist/.env"
printf 'must not publish\n' >"$dist/source.ts"
sh "$root/scripts/package-pages.sh" "$work/combined" "$dist"
grep -q 'href="B1-2/"' "$work/combined/index.html"
cmp "$dist/index.html" "$work/combined/B1-2/index.html"
cmp "$dist/assets/app.js" "$work/combined/B1-2/assets/app.js"
test ! -e "$work/combined/B1-2/.env"
test ! -e "$work/combined/B1-2/source.ts"
printf 'must not publish\n' >"$dist/assets/app.js.map"
if sh "$root/scripts/package-pages.sh" "$work/rejected-map" "$dist"; then
  printf 'Packaging must reject non-runtime assets\n' >&2; exit 1
fi
rm "$dist/assets/app.js.map"
ln -s "$dist/.env" "$dist/assets/link.js"
if sh "$root/scripts/package-pages.sh" "$work/rejected-link" "$dist"; then
  printf 'Packaging must reject symlink assets\n' >&2; exit 1
fi
test ! -e "$work/rejected-link"

# Test validation in a disposable source tree without changing the checkout.
fixture=$work/fixture
mkdir -p "$fixture/scripts" "$fixture/coursework/B1-1"
cp "$root/scripts/package-pages.sh" "$fixture/scripts/"
cp -R "$root/coursework/B1-1/index.html" "$root/coursework/B1-1/css" \
  "$root/coursework/B1-1/js" "$root/coursework/B1-1/images" "$fixture/coursework/B1-1/"
printf '%s\n' 'synthetic local file' >"$fixture/coursework/B1-1/css/local.txt"
if sh "$fixture/scripts/package-pages.sh" "$work/rejected-portfolio"; then
  printf 'B1-1 packaging must reject non-runtime files in asset directories\n' >&2
  exit 1
fi
test ! -e "$work/rejected-portfolio"

# Simulate a failed copy after packaging has reserved its destination.
mkdir "$work/bin"
cat >"$work/bin/cp" <<'EOF'
#!/bin/sh
case $1 in */B1-1/index.html) exit 73 ;; esac
exec "$REAL_CP" "$@"
EOF
chmod +x "$work/bin/cp"
status=0
REAL_CP=$(command -v cp) PATH="$work/bin:$PATH" \
  sh "$root/scripts/package-pages.sh" "$work/retry" || status=$?
test "$status" -eq 73
test ! -e "$work/retry" || { printf 'Failed packaging left a partial output\n' >&2; exit 1; }
sh "$root/scripts/package-pages.sh" "$work/retry"
cmp "$site/index.html" "$work/retry/index.html"
printf 'Pages package checks passed: runtime allowlist, optional B1-2, no secrets/maps/symlinks/overwrite\n'
