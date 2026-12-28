url=http://localhost:${PORT:-3000}

echo '--- GET all films'
curl -s "$url/api/films"
echo

echo '--- GET film by its id'
curl -s "$url/api/films/1"
echo

echo '--- POST add new film'
curl -s -X 'POST' -H 'Content-Type: application/json' -d '{"title": "test", "year": 1986, "rating": 8.9, "director_id": 1}' "$url/api/films"
echo

echo '--- PUT edit all rows of film'
curl -s -X 'PUT' -H 'Content-Type: application/json' -d '{"title": "the good movie", "year": 1986, "rating": 8.9, "director_id": 1}' "$url/api/films/7"
echo

echo '--- PUT edit all rows of film with invalid year'
curl -s -i -X PUT -H 'Content-Type: application/json'   -d '{"title":"Nobody","year":2000.5,"director_id":1}' localhost:$PORT/api/films/1
echo


echo '--- DELETE a film by its id'
curl -s -X 'DELETE' "$url/api/films/7"
echo

echo '--- DELETE a film by invalid id'
curl -s -i -X 'DELETE' "$url/api/films/42"
echo