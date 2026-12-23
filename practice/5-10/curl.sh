url=http://localhost:${PORT:-3000}

echo '--- GET with a query string'
curl -s "$url/echo?search=aw"
echo

echo '--- POST with a JSON body'
curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird"}' "$url/echo"
echo

echo '--- PUT with a JSON body'
curl -s -X PUT -H 'Content-Type: application/json' -d '{"test": "test"}' "$url/echo"
echo

echo '--- DELETE with a JSON body'
curl -s -X DELETE -H 'Content-Type: application/json' -d '{"test": "test"}' "$url/echo"
echo