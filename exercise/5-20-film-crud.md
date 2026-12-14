# 5-20 Create, update and delete films: a REST API

The film API of 4-10 can only read. In this exercise it gets the routes that write: `POST` creates a film, `PUT`
replaces one and `DELETE` removes one, each with the status code that goes with it. The API gets a directory of its
own, shaped as Assignment 2, and a `curl.sh` with one request per route.

You need 4-10 done, and MariaDB running with the database `film`. When you are done, this directory is new:

```
practice/5-20/
├── .env.example     the settings, without your password
├── db/
│   └── create.sql   from practice/3-10/
├── src/
│   ├── database.js  from practice/3-30/
│   ├── film.js      from practice/3-30/, with two new functions
│   └── api.js       the router from practice/4-10/, with three new routes
├── app.js           the server from practice/4-10/
└── curl.sh          the requests
```

## Background: REST

A REST API is built around *resources*, here the films, each with a URL of its own. The method says what to do with
it, and the status code says how it went:

| Request | Does | Answers |
|---|---|---|
| `GET /api/films` | read all | 200 and an array |
| `GET /api/films/1` | read one | 200 and the film, or 404 |
| `POST /api/films` | create one, from the body | 201 *Created* and the new film, with its id |
| `PUT /api/films/1` | replace one, every field from the body | 200 and the film, or 404 |
| `DELETE /api/films/1` | delete one | 200 and a message, or 404 |

The routes stay short: they read the request, call a function in `film.js`, and answer. The SQL is in `film.js`, as
before.

`INSERT`, `UPDATE` and `DELETE` give no rows back. `pool.query()` then gives a *result* object instead:

- `result.insertId` is the id the database gave the new row.
- `result.affectedRows` is how many rows the query found: `0` means that there was no film with that id, so 404.

## 1. The project directory

Copy the files from the root of your repo:

```bash
mkdir -p practice/5-20/db practice/5-20/src
cp practice/3-10/create.sql practice/5-20/db/
cp practice/3-30/database.js practice/3-30/film.js practice/5-20/src/
cp practice/4-10/api.js practice/5-20/src/
cp practice/4-10/app.js practice/5-20/
cp practice/3-30/.env practice/5-20/
```

Two imports point to the old places. Change them:

| File | Before | After |
|---|---|---|
| `src/api.js` | `'../3-30/film.js'` | `'./film.js'` |
| `app.js` | `'./api.js'` | `'./src/api.js'` |

Add `PORT=3000` as the first line of `practice/5-20/.env`. Create `practice/5-20/.env.example` with the same lines,
and `your-password` instead of your password: that is the one you commit.

Add a script to `scripts` in the `package.json` in the root of your repo:

```json
"film-api": "node --env-file=practice/5-20/.env practice/5-20/app.js"
```

Load the data again from the new place, so the database starts from the films of `create.sql`. Then start the
server:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run film-api
```

In another terminal, check that the API answers as before:

```bash
curl http://localhost:3000/api/films/1
```

```text
{"id":1,"title":"Spirited Away","year":2001,"rating":8.6,"director_id":1}
```

Does the server start on another port than the one in `.env`? A `PORT` set in the terminal wins over the file. Run
`unset PORT` in the terminal of the server, and start it again.

The directory now has the shape of `assignment/a2/` in Assignment 2, with films instead of missions:

```
practice/5-20/
├── .env             your settings, not committed
├── .env.example     the same, without your password
├── db/
│   └── create.sql
├── src/
│   ├── api.js
│   ├── database.js
│   └── film.js
└── app.js
```

## 2. A body in the request

`POST` and `PUT` send the film in the body of the request, as JSON, as in 5-10. Express does not read the body by
itself: `express.json()` does, and puts the object in `req.body`. In `app.js`, add it before the router:

```js
// Read a JSON body into req.body
app.use(express.json())
app.use('/api', api)
```

The order matters. Express runs the middleware and the routes in the order of the `app.use()` lines, and each one
passes the request on with `next()` or answers it. So the body is read before the router gets the request, and
every route in `api.js` has `req.body` ready. A request goes through `app.js` like this:

```mermaid
flowchart LR
  C[curl] --> J["express.json()<br>body to req.body"]
  J -->|"next()"| A["router in api.js<br>/api/films"]
  A -->|"await addFilm(...)"| F["film.js<br>SQL"]
  F --> D[(MariaDB)]
  A -->|"res.json(...)"| C
  A -->|"no route matched, next()"| N["404 handler"]
  A -->|"an error is thrown"| E["error handler<br>500"]
```

The router answers most requests itself. A path that no route matches goes on to the 404 handler, and an error in a
route, such as a database that does not answer, goes to the error handler: both are from 4-10, last in `app.js`.

`req.body` is only filled when the request says `Content-Type: application/json`. Without that header it is
`undefined`, and the routes below fail with it, so every `curl` that sends a body has `-H`.

## 3. POST: create a film

`film.js` already has `addFilm()` from 3-30, which gives the id of the new film. The route creates the film, reads it
back, and answers 201. In `api.js`, add `addFilm` to the import, and the route:

```js
router.post('/films', async (req, res) => {
  const id = await addFilm(req.body)
  res.location(`/api/films/${id}`)
  res.status(201).json(await getFilm(id))
})
```

Restart the server, and create a film. `-i` shows the status line and the headers too. `$PORT` is the port of the
server in `.env`; set it once in the terminal where you run curl, not in the one of the server:

```bash
export PORT=3000
curl -s -i -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Persona","year":1966,"rating":8.1,"director_id":3}' localhost:$PORT/api/films
```

The `\` at the end of a line goes on with the command on the next line.

### 3.1 Created

The answer ends with the new film:

```text
{"id":7,"title":"Persona","year":1966,"rating":8.1,"director_id":3}
```

Above it, the status line says `HTTP/1.1 201 Created`, and among the headers is `Location: /api/films/7`.
`res.location()` set that header: the URL of the new film, where the client can ask for it later without reading the
id out of the body. The database gave the film the id 7, the next after the six of `create.sql`.

## A tip: log each request

Put the logger middleware from 5-10 in `app.js` here too, right after `express.json()`. Then each request is printed
in the terminal of the server, with its method, its path and its body. It shows the flow: that the request reached
the server, and what it had with it. And when an answer is not what you expected, it is the first place to look.

## 4. PUT: replace a film

A `PUT` sends the whole film, and every field is replaced. Add `updateFilm()` to `film.js`. It gives
`affectedRows`, so the route can tell a film that is not there:

```js
/**
 * Replace every field of a film, and give the number of rows it found: 0 when there is no film with that id.
 * @param {number} id
 * @param {object} film with title, year, rating and director_id
 * @returns {Promise<number>}
 */
export async function updateFilm(id, { title, year, rating, director_id }) {
  const [result] = await pool.query(
    'UPDATE film SET title = ?, year = ?, rating = ?, director_id = ? WHERE id = ?',
    [title, year, rating, director_id, id]
  )
  return result.affectedRows
}
```

The route checks the id as `GET /films/:id` does, then answers 404 or the updated film:

```js
router.put('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const found = await updateFilm(id, req.body)
  if (found === 0) {
    return res.status(404).json({ error: `Film ${id} not found` })
  }
  res.json(await getFilm(id))
})
```

Restart the server, and give film 7 a new rating:

```bash
curl -s -X PUT -H 'Content-Type: application/json' \
  -d '{"title":"Persona","year":1966,"rating":8.2,"director_id":3}' localhost:$PORT/api/films/7
```

### 4.1 Replaced

```text
{"id":7,"title":"Persona","year":1966,"rating":8.2,"director_id":3}
```

The answer is the film as it is now in the database. Send the same to film 42: `{"error":"Film 42 not found"}`, since
`affectedRows` was 0.

## 5. DELETE: remove a film

Write `deleteFilm(id)` in `film.js`, in the same way as `updateFilm()`: a `DELETE FROM film WHERE id = ?` that gives
`affectedRows`. Then the route `DELETE /films/:id`: 400 for an id that is not a number, 404 when nothing was deleted,
and otherwise 200 with a message:

```json
{ "message": "Film 7 deleted" }
```

<details>
<summary>A solution: <code>deleteFilm()</code> in <code>practice/5-20/src/film.js</code></summary>

```js
/**
 * Delete a film, and give the number of rows it deleted: 0 when there is no film with that id.
 * @param {number} id
 * @returns {Promise<number>}
 */
export async function deleteFilm(id) {
  const [result] = await pool.query('DELETE FROM film WHERE id = ?', [id])
  return result.affectedRows
}
```

</details>

<details>
<summary>A solution: the route in <code>practice/5-20/src/api.js</code></summary>

```js
router.delete('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const deleted = await deleteFilm(id)
  if (deleted === 0) {
    return res.status(404).json({ error: `Film ${id} not found` })
  }
  res.json({ message: `Film ${id} deleted` })
})
```

</details>

Restart the server, and delete film 7:

```bash
curl -s -X DELETE localhost:$PORT/api/films/7
```

### 5.1 Deleted

```text
{"message":"Film 7 deleted"}
```

Ask for film 7 with `GET`, or delete it again: both answer 404 now.

## 6. The requests in curl.sh

Write `practice/5-20/curl.sh` as in 5-10: one request per route, `GET /films`, `GET /films/1`, `POST`, `PUT` and
`DELETE`, and at least one request that fails, with `-i` so the status shows. Load the data again first, so the new
film gets id 7, and run it:

```bash
bash practice/5-20/curl.sh
```

<details>
<summary>A start</summary>

```bash
#!/usr/bin/env bash
# Requests to the film API, one per route and two that fail. Start the server first: npm run film-api
# Run with: bash practice/5-20/curl.sh

url=http://localhost:${PORT:-3000}/api

echo '--- GET /films'
curl -s "$url/films"
echo

echo '--- POST /films'
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Persona","year":1966,"rating":8.1,"director_id":3}' "$url/films"
echo
```

</details>

## 7. What a bad body does

Send three bad requests: a `POST` with no body at all, one without a `title`, and one with a director that does not
exist:

```bash
curl -s -i -X POST localhost:$PORT/api/films
curl -s -i -X POST -H 'Content-Type: application/json' -d '{"year":1966,"director_id":3}' localhost:$PORT/api/films
curl -s -i -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Nobody","year":2000,"director_id":42}' localhost:$PORT/api/films
```

All three answer 500, and the server logs the error: a `TypeError` for the first, and an error from the database for
the other two. For director 42 it is the foreign key from 3-10 that refuses the film, with the code
`ER_NO_REFERENCED_ROW_2`. The fault is the client's in all three, so the answer should be 400 with a message that says
what is wrong. That is the next exercise.

## Check and commit

If you did 4-50, its tests read the same database and expect the data of `create.sql`. Load it again first:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run check
git add package.json practice/5-20
git status
git commit -m "5-20 Create, update and delete films"
```

`git status` must not show `practice/5-20/.env` as added. If you have a remote of your own, push with `git push`.

### Verify

- [ ] `POST /api/films` answers 201, `Location` and the new film, with its id.
- [ ] `PUT` and `DELETE` answer 200, 404 for a film that does not exist, and 400 for an id that is not a number.
- [ ] `bash practice/5-20/curl.sh` makes one request per route, and at least one that fails.
- [ ] You can say what `insertId` and `affectedRows` are, and which status code each route gives.

<details>
<summary>The new film does not get id 7</summary>

The database does not reuse an id, even when its film is deleted. Load `db/create.sql` again to start over from six
films.

</details>

## Read more

- [A REST API](../doc/rest-api.md): resources, the routes, and which status code when
- HTTP response status codes, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- The result of an `INSERT`, `UPDATE` or `DELETE` in mysql2: https://sidorares.github.io/node-mysql2/docs/examples/queries/simple-queries/insert
