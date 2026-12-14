#!/usr/bin/env bash
# Check your Assignment 2 before you hand it in. Run it from the root of your repo, with MariaDB or MySQL running and
# db/create.sql loaded:
#
#   bash exercise/check/a2.bash
#
# It checks that the files are where they should be, starts your server on a free port, calls the routes and stops
# the server again, and runs npm run check. It changes no files; the missions it adds, it deletes again.

dir=assignment/a2
here=exercise/check
failed=0
vg_failed=0
vg_ran=no
pid=
log=

ok() { printf '  ok    %s\n' "$1"; }
fail() {
  printf '  FAIL  %s\n' "$1"
  failed=$((failed + 1))
}
# The failing tests, each with its error message (and the values, when the message only says that they differ)
failing() {
  printf '%s\n' "$1" | awk '
    /failing tests:/ { list = 1; next }
    list && /^✖ / { sub(/ \([0-9.]+ms\)$/, ""); print; want = 1; more = 0; next }
    list && more && NF { sub(/^ */, "    "); print; more = 0; next }
    list && want && /Error/ {
      sub(/^ *[A-Za-z]*Error( \[[A-Za-z_]+\])?: */, "    "); print; want = 0; more = /:$/
    }
  '
}
show() { printf '%s\n' "$1" | tail -n "${2:-8}" | sed 's/^/        /'; }

stop_server() {
  if [ -n "$pid" ]; then
    kill "$pid" 2>/dev/null
    wait "$pid" 2>/dev/null
    pid=
  fi
}
cleanup() {
  stop_server
  if [ -n "$log" ]; then rm -f "$log"; fi
}
trap cleanup EXIT

if [ ! -f package.json ] || [ ! -f "$here/a2-g.js" ]; then
  echo "Run this from the root of your repo: bash exercise/check/a2.bash" >&2
  exit 2
fi

echo "== The files in $dir/"
for file in README.md report.md .env.example db/create.sql app.js; do
  if [ -f "$dir/$file" ]; then ok "$file"; else fail "$file is missing"; fi
done
if [ -f "$dir/curl.sh" ]; then ok "curl.sh"; elif [ -n "$(ls -A "$dir/bruno" 2>/dev/null)" ]; then ok "bruno/"; else
  fail "no curl.sh and no bruno/: your requests to try the API are missing"
fi
if [ -f "$dir/.env.example" ]; then
  for var in PORT DB_HOST DB_PORT DB_USER DB_PASSWORD DB_DATABASE JWT_SECRET; do
    grep -q "^$var=" "$dir/.env.example" || fail ".env.example has no line $var="
  done
fi
if git ls-files --error-unmatch "$dir/.env" >/dev/null 2>&1; then
  fail ".env is committed; remove it from Git with: git rm --cached $dir/.env"
fi
if [ -f "$dir/report.md" ]; then
  if grep -q 'https\?://' "$dir/report.md"; then ok "report.md has a link"; else
    fail "report.md has no link to your video"
  fi
fi

echo "== The script in package.json"
if [ "$(npm pkg get scripts.a2)" = "{}" ]; then fail "no script \"a2\""; else ok "npm run a2"; fi

if [ ! -f "$dir/.env" ]; then
  fail "no $dir/.env: create it with cp $dir/.env.example $dir/.env"
  echo "== The server: skipped, it needs $dir/.env"
else
  echo "== The server"
  port=$((20000 + RANDOM % 20000))
  log=$(mktemp)
  PORT=$port node --env-file="$dir/.env" "$dir/app.js" >"$log" 2>&1 &
  pid=$!
  up=no
  for _ in $(seq 50); do
    if curl -s -o /dev/null "http://localhost:$port/api/missions"; then
      up=yes
      break
    fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.2
  done
  if [ $up = no ]; then
    fail "the server does not start on PORT=$port:"
    show "$(cat "$log")"
  else
    ok "the server answers on PORT=$port"
    echo "== The API, for G"
    if out=$(BASE_URL=http://localhost:$port node --test "$here/a2-g.js" 2>&1); then
      ok "all checks pass"
    else
      fail "some checks fail:"
      show "$(failing "$out")" 30
    fi
    if grep -qE 'ECONNREFUSED|Access denied|Unknown database' "$log"; then
      echo "        The server cannot reach the database: is the database running, and are the values in $dir/.env right?"
      echo "== The API, for VG: skipped, the server cannot reach the database"
    else
      echo "== The API, for VG (only needed for VG)"
      vg_ran=yes
      if out=$(BASE_URL=http://localhost:$port node --test "$here/a2-vg.js" 2>&1); then
        ok "all checks pass"
      else
        printf '  FAIL  %s\n' "some checks fail:"
        vg_failed=1
        show "$(failing "$out")" 30
      fi
    fi
  fi
  stop_server
fi

echo "== npm run check"
if out=$(npm run check 2>&1); then ok "npm run check passes"; else
  fail "npm run check fails:"
  show "$out" 15
fi

echo
if [ $failed -eq 0 ]; then echo "All checks for G pass."; else echo "$failed checks for G fail."; fi
if [ $vg_ran = yes ] && [ $vg_failed -eq 0 ]; then echo "The checks of the API for VG pass."; fi
echo "The script checks a part of the requirements: read them again in exercise/assignment-2.md before you hand in."
[ $failed -eq 0 ]
