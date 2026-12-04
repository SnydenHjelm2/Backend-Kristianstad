# 4-10 Express and the database: the film API

The commands of your terminal program become routes. You write an Express server whose routes call the same
functions in `film.js`, the module with the SQL: the argument comes from the URL instead of the command line, and the
answer is JSON instead of text. On the way you see what happens when an `await` is missing, and when the database does
not answer.

You need MariaDB running with the database `film`, and `practice/3-30/` with `film.js`, `database.js` and `.env`.
When you are done, your repo has:

```
practice/4-10/
├── app.js   the server, with an error handler
└── api.js   the routes, in a router
```

## Background: a route that waits for the database

A function in `film.js` is `async`: it returns a promise, and the rows come later. A route that uses it is `async`
too, and `await`s the rows before it answers:

```js
router.get('/films', async (req, res) => {
  res.json(await getFilms())
})
```

Two things are new compared with the routes of week 2:

- **The pool stays open.** `film.js` imports the pool from `database.js` once, when the server starts, and every
  request borrows a connection from it. The server never calls `pool.end()`; the connections close when you stop the
  server.
- **An error in an `async` route.** If the database does not answer, the promise is *rejected* and `await` throws.
  Express 5 catches that and sends the error to its error handler, which answers 500. You need no `try`/`catch` in the
  route for that.

### From a command to a route

Each command of the terminal program is a call to a function in `film.js`, with an argument from the command line
and the answer as text. A route does the same, with the argument from the URL and the answer as JSON:

| Command | Calls | Route |
|---|---|---|
| `film list` | `getFilms()` | `GET /api/films` |
| `film show 1` | `getFilm(1)` | `GET /api/films/1` |
| `film search aw` | `searchFilms('aw')` | `GET /api/films?search=aw` |
| `director list` | `getDirectors()` | `GET /api/directors` |
| `film add ...` | `addFilm({ ... })` | `POST /api/films`, in week 5 |

`film.js` does not change: it does not know if a command or a route calls it. That is why the SQL is kept in a module
of its own.

## 1. The routes

Create `practice/4-10/api.js`, a router with two routes to start with:

```js
import express from 'express'
import { getFilms, getFilm, getDirectors, searchFilms } from '../3-30/film.js'

const router = express.Router()

/** A whole number from the URL, or undefined when it is not one. */
function toId(value) {
  return /^\d+$/.test(value) ? Number(value) : undefined
}

router.get('/films', async (req, res) => {
  res.json(await getFilms())
})

router.get('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const film = await getFilm(id)
  if (!film) {
    return res.status(404).json({ error: `Film ${id} not found` })
  }
  res.json(film)
})

export default router
```

- The import goes one directory up, to `practice/3-30/film.js`.
- `GET /films/:id` answers 400 when the id is not a whole number, and 404 when `getFilm()` gives `undefined`.

### 1.1 The directors and a search

Write the rest yourself, as the table in the background says:

- `GET /directors` answers with all directors, from `getDirectors()`.
- `GET /films?search=aw` answers with the films that `searchFilms('aw')` finds. Without `search` in the query
  string, `GET /films` gives all films as before.

Start from this frame in `api.js`: add the new route, and change the route `GET /films` you have. Put both before
`export default router`:

```js
router.get('/directors', async (req, res) => {
  // Answer with all directors
})

router.get('/films', async (req, res) => {
  // A search in the query string? Then answer with the films that searchFilms() finds, and return
  // Otherwise answer with all films, as before
})
```

`req.query.search` is the text after `?search=`, or `undefined` when the query string has no `search`.

<details>
<summary>A solution: <code>GET /directors</code></summary>

```js
router.get('/directors', async (req, res) => {
  res.json(await getDirectors())
})
```

</details>

<details>
<summary>A solution: the search in <code>GET /films</code></summary>

```js
router.get('/films', async (req, res) => {
  if (req.query.search !== undefined) {
    return res.json(await searchFilms(req.query.search))
  }
  res.json(await getFilms())
})
```

`return` stops the route after the first answer, so it does not answer twice.

</details>

## 2. The server

Create `practice/4-10/app.js`: the router under `/api`, a 404 for every other path, and the server:

```js
import express from 'express'
import api from './api.js'

const app = express()
const port = process.env.PORT ?? 3000

app.use('/api', api)

// Every other path: 404 with an error as JSON
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(port, (error) => {
  if (error) {
    throw error
  }
  console.log(`Films listening on http://localhost:${port}`)
})
```

Start it with the `.env` that has the settings of the database:

```bash
node --env-file=practice/3-30/.env practice/4-10/app.js
```

## 3. Try it

Load the data again, so the films are the six from `create.sql`:

```bash
mariadb -u student -pP@ssw0rd film < practice/3-10/create.sql
```

With the server running, ask for the first film in another terminal:

```bash
curl http://localhost:3000/api/films/1
```

### 3.1 The first film

```text
{"id":1,"title":"Spirited Away","year":2001,"rating":8.6,"director_id":1}
```

Try the others too, with `curl -i` to see the status codes: `/api/films`, `/api/films/42` (404), `/api/films/abc`
(400), `/api/films?search=aw`, `/api/directors` and `/api/nope` (404). Or open them in the browser.

The answer of `/api/films` has `director` with the name, and `/api/films/1` and the search have `director_id`: they
come from different queries in `film.js`, and the route passes on what it gets.

## 4. When an `await` is missing

Remove the `await` in `GET /directors`, so the line is `res.json(getDirectors())`, and restart the server (`Ctrl+C`,
then start it again). Ask for the directors:

```bash
curl http://localhost:3000/api/directors
```

The answer is `{}`. `getDirectors()` returns a promise, not the rows, and `res.json()` turns the promise into JSON
right away, before the database has answered. A promise has no keys of its own, so it becomes `{}`. No error, no
warning: only the wrong answer. When a route answers `{}`, look for the missing `await` first.

Put the `await` back.

## 5. When the database fails

Start the server with a wrong password. A variable set before the command wins over the one in `.env`, so this
changes only the password, for this one run:

```bash
DB_PASSWORD=wrong node --env-file=practice/3-30/.env practice/4-10/app.js
```

Ask for the films with `curl -i http://localhost:3000/api/films`. Express answers 500, as an HTML page with the error
and the *stack trace*: the lines of your code, with their paths on your computer. Useful for you, but not something to
show a stranger, and a client of a JSON API cannot read it.

Add an error handler to `app.js`, after the 404 handler and before `app.listen()`:

```js
// An error in a route, such as a database that does not answer: 500 with an error as JSON. Express knows an error
// handler by its four parameters.
app.use((error, req, res, _next) => {
  console.error(error)
  res.status(500).json({ error: 'Something went wrong on the server' })
})
```

- Express knows that it is an error handler because the function has four parameters. `next` is not used, but it
  must be there; the `_` at the start tells ESLint that it is unused on purpose.
- `console.error(error)` writes the whole error in the terminal of the server, where you can read it. The client gets
  only the short message.

Stop the server with `Ctrl+C`, start it again with the wrong password, and ask again:

```bash
curl -i http://localhost:3000/api/films
```

### 5.1 The error as JSON

```text
HTTP/1.1 500 Internal Server Error
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
```

The body is `{"error":"Something went wrong on the server"}`, and the terminal of the server shows
`Error: Access denied for user 'student'...`. Restart the server without `DB_PASSWORD=wrong`, and it works again.

## Check and commit

```bash
npm run check
git add practice/4-10
git commit -m "4-10 Express and the database: the film API"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `GET /api/films`, `/api/films/1`, `/api/films?search=aw` and `/api/directors` answer with JSON from the database.
- [ ] `/api/films/42` gives 404 and `/api/films/abc` gives 400, both with an error as JSON.
- [ ] You can say why a missing `await` gives `{}`.
- [ ] With a wrong password the server answers 500 with JSON, and logs the error in its terminal.

<details>
<summary><code>Error: listen EADDRINUSE: address already in use :::3000</code></summary>

Another server is running on port 3000, maybe your to-do API from `npm run dev`, or a server you started before. Stop
it with `Ctrl+C` in its terminal, or start this one on another port: `PORT=3001 node --env-file=...`.

</details>

<details>
<summary>Every route answers 500, and the server says <code>ECONNREFUSED</code> or <code>Access denied</code></summary>

The error handler answers 500 since the database does not. Start the server with `--env-file=practice/3-30/.env`, and
see "The database" in [Troubleshooting](../doc/troubleshooting.md#the-database).

</details>

<details>
<summary>A route answers <code>{}</code></summary>

An `await` is missing, as in step 4: `res.json(getFilms())` instead of `res.json(await getFilms())`. Check also that
the route function is `async`; without it, `await` is a syntax error.

</details>

<details>
<summary><code>Cannot find module '.../3-30/film.js'</code></summary>

The import path is relative to the file it is in. From `practice/4-10/` it is one level up to `practice/`:
`'../3-30/film.js'`.

</details>

## Challenge

Add `GET /api/directors/:id/films` with the films of one director: a new function in `film.js` with a `WHERE` and a
`?`, 400 for an id that is not a whole number, and 404 for a director that does not exist.

## Read more

- [Node.js with MariaDB](../doc/mysql2.md), the section "In an Express app".
- Error handling in Express, with the error handler and `async` routes: https://expressjs.com/en/guide/error-handling.html
- What changed in Express 5, with "Rejected promises handled from middleware and handlers":
  https://expressjs.com/en/guide/migrating-5.html
- `await`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await
