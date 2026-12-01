# 4-50 Tests for the film project: the model, a route, and a test first (optional)

*Optional.* The film project of 4-40 gets its first tests: one file for the model, against the database, and
one for the routes, over HTTP. Then you write a test before the code it tests. This exercise shows the way, with a
few tests; it does not test everything. Go on with more tests on your own, or take the idea into Assignment 1.

You need 4-40 done, and MariaDB running. When you are done, these files are new or changed:

```
practice/4-40/src/
├── film.js          a new function, getDirector(id)
├── film.test.js     tests of the model
└── api.test.js      tests of the routes
```

## Background: a test that needs the database

The tests of weeks 1 and 2 needed nothing but the code. These need MariaDB, and the settings in `.env`. Two things
follow:

- A test file reads `.env` itself, with `process.loadEnvFile()`, since `npm test` runs it without `--env-file`.
- The tests are *skipped* when there is no `.env` or MariaDB does not answer. Then `npm run check` still passes on a
  computer without the database, and the output says why the tests did not run.

The tests only read, so they do not change your data. They expect the data from `db/create.sql`.

## 1. The model

Create `practice/4-40/src/film.test.js`:

```js
import { describe, test, after } from 'node:test'
import assert from 'node:assert/strict'

// The tests need the database. They read practice/4-40/.env themselves, and are skipped when it is missing or
// MariaDB does not answer: then npm run check passes on a computer without the database.
let skip = false
try {
  process.loadEnvFile(new URL('../.env', import.meta.url))
} catch {
  skip = 'no database: .env is missing'
}

// Imported after the settings are read, since database.js creates the pool from process.env
const { default: pool } = await import('./database.js')
const { getFilm } = await import('./film.js')

if (!skip) {
  try {
    await pool.query('SELECT 1')
  } catch (error) {
    skip = `no database: MariaDB does not answer (${error.code ?? error.message})`
  }
}

after(() => pool.end())

describe('the model, against the database', { skip }, () => {
  test('getFilm gives the film with that id', async () => {
    const film = await getFilm(1)
    assert.equal(film.title, 'Spirited Away')
  })

  test('getFilm gives undefined for a film that does not exist', async () => {
    assert.equal(await getFilm(42), undefined)
  })
})
```

- `new URL('../.env', import.meta.url)` is the path from this file: `src/` and one level up.
- `database.js` and `film.js` are imported with `await import()`, after `.env` is read. A plain `import` at the top
  would run first, and the pool would get no settings.
- `{ skip }` skips the whole `describe` when `skip` holds a reason.
- `after()` closes the pool when the tests are done; without it, the test never ends.

Run only this project's tests:

```bash
npm test -- practice/4-40
```

Two tests pass. Move `practice/4-40/.env` away for a moment (`mv practice/4-40/.env practice/4-40/.env.away`) and run
again: the tests are skipped, and the reason is on the line of the `describe`, after a `#`. Move it back.

## 2. A route

A route is tested over HTTP, with `fetch()`, as in week 2. `app.js` starts the server on port 3000 when it is
imported, so the test does not use it. It builds a small app of its own with only the router, on a free port: `0`
lets the system choose one.

Create `practice/4-40/src/api.test.js`. The start is the same as in `film.test.js`, then the app:

```js
import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'

let skip = false
try {
  process.loadEnvFile(new URL('../.env', import.meta.url))
} catch {
  skip = 'no database: .env is missing'
}

const { default: pool } = await import('./database.js')
const { default: api } = await import('./api.js')

if (!skip) {
  try {
    await pool.query('SELECT 1')
  } catch (error) {
    skip = `no database: MariaDB does not answer (${error.code ?? error.message})`
  }
}

// A small app with only the router, on a free port (0), for the tests
let server
let base
before(() => {
  const app = express()
  app.use('/api', api)
  server = app.listen(0)
  base = `http://localhost:${server.address().port}/api`
})

after(() => {
  server.close()
  return pool.end()
})

describe('the routes, against the database', { skip }, () => {
  test('GET /films/1 gives 200 and the film', async () => {
    const res = await fetch(`${base}/films/1`)
    assert.equal(res.status, 200)
    const film = await res.json()
    assert.equal(film.title, 'Spirited Away')
  })
})
```

Run `npm test -- practice/4-40` again: three tests pass.

### 2.1 The errors

Add two tests in the `describe`: `/films/42` gives 404 and `{ error: 'Film 42 not found' }`, and `/films/abc` gives
400. They pass at once, since the route already does that.

<details>
<summary>A solution</summary>

```js
  test('GET /films/42 gives 404 and an error', async () => {
    const res = await fetch(`${base}/films/42`)
    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: 'Film 42 not found' })
  })

  test('GET /films/abc gives 400', async () => {
    const res = await fetch(`${base}/films/abc`)
    assert.equal(res.status, 400)
  })
```

</details>

## 3. A test first

So far the code was there before the tests. Now the other way round: the model gets `getDirector(id)`, one director
or `undefined`, and you write its test first.

Add `getDirector` to the `await import('./film.js')` line in `film.test.js`, and this test in the `describe`:

```js
  test('getDirector gives the director with that id, or undefined', async () => {
    assert.deepEqual(await getDirector(3), { id: 3, name: 'Ingmar Bergman', country: 'Sweden' })
    assert.equal(await getDirector(42), undefined)
  })
```

Run the tests. The new test fails with `getDirector is not a function`, since `film.js` has no such export yet. That
is the point: the test says what the function should do, and it fails until the function does it.

Now write `getDirector()` in `film.js`, in the same way as `getFilm()`, until the test passes.

<details>
<summary>A solution</summary>

```js
/**
 * One director, or undefined if there is none with that id.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
export async function getDirector(id) {
  const [rows] = await pool.query('SELECT * FROM director WHERE id = ?', [id])
  return rows[0]
}
```

</details>

Writing the test first is called *test-driven development*, TDD. You decide what the code should do before you write
it, and you know when it is done: when the test passes.

## 4. On your own

The same two patterns test the rest. Some ideas, in the order you might take them:

- `GET /directors`: 200 and three directors.
- `searchFilms('aw')`: two films. If you did 4-20, `filterFilms()` with one filter and with two.
- A route of your own, test first: `GET /api/directors/:id` with `getDirector()`, 404 and 400 as for the films.

## Check and commit

```bash
npm run check
git add practice/4-40/src
git commit -m "4-50 Tests for the film project"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `npm test -- practice/4-40` runs the tests of the model and the routes, and they pass.
- [ ] Without `practice/4-40/.env` the tests are skipped, and `npm run check` still passes.
- [ ] `getDirector()` was written after its test, and you saw the test fail first.

<details>
<summary>The tests never end, and <code>npm test</code> hangs</summary>

The pool, or the server of the test, is still open. Check that `after()` closes both: `server.close()` and
`pool.end()`.

</details>

<details>
<summary>The tests are skipped, though MariaDB is running</summary>

The reason is in the output. `.env is missing`: the file is not in `practice/4-40/`. `MariaDB does not answer`: the
settings in it are wrong; see "The database" in [Troubleshooting](../doc/troubleshooting.md#the-database).

</details>

## Read more

- [Testing with Node.js](../doc/testing-with-node.md): hooks, `skip`, async tests, and testing a server with
  `fetch()`.
- `process.loadEnvFile()`: https://nodejs.org/api/process.html#processloadenvfilepath
- Test-driven development, in short, by Martin Fowler: https://martinfowler.com/bliki/TestDrivenDevelopment.html
