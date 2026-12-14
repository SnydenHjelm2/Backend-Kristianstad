# 5-30 Validate the input: 400 instead of 500

A client can send anything in a body: no body at all, a film without a title, a year that is text, a director that
does not exist. In 5-20 such a request ended as 500, since the database refused it. In this exercise the API checks
the body first and answers 400, with a message that says what is wrong. The check is a function of its own, with tests.

You need 5-20 done. When you are done, these files are new or changed:

```
practice/5-20/src/
├── validate.js        validateFilm(film), new
├── validate.test.js   its tests, given
├── film.js            a new function, getDirector(id)
└── api.js             POST and PUT check the body
```

## Background: 400, 404 or 500

The status code tells the client whose fault it was, and what to do about it:

| Code | Means | Here |
|---|---|---|
| 400 *Bad Request* | the request is wrong; do not send it again as it is | a missing title, a year that is text, a director that does not exist |
| 404 *Not Found* | the resource is not there | `PUT /api/films/42` |
| 500 *Internal Server Error* | the server failed; it is not the client's fault | the database is down |

A 500 for a missing title tells the client nothing, and fills the server's log with errors that are not errors.

The check is split in two. `validateFilm()` looks only at the body: is each field there, and of the right type? It
needs no database, so it is easy to test. That the director exists needs a query, so the route asks `film.js` for
that.

## 1. The tests

How a test file is built, and how `describe()` groups the tests, is in
[Testing with Node.js](../doc/testing-with-node.md). Create `practice/5-20/src/validate.test.js`:

```js
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { validateFilm } from './validate.js'

const film = { title: 'Persona', year: 1966, rating: 8.1, director_id: 3 }

describe('validateFilm', () => {
  test('a film with every field is fine', () => {
    assert.equal(validateFilm(film), undefined)
  })

  test('rating may be left out', () => {
    assert.equal(validateFilm({ title: 'Persona', year: 1966, director_id: 3 }), undefined)
  })

  test('no body at all', () => {
    assert.equal(validateFilm(undefined), 'The body must be a JSON object')
  })

  test('title is missing, or empty', () => {
    assert.equal(validateFilm({ ...film, title: undefined }), 'title is required')
    assert.equal(validateFilm({ ...film, title: '  ' }), 'title is required')
  })

  test('year is not a whole number', () => {
    assert.equal(validateFilm({ ...film, year: '1966' }), 'year must be a whole number')
    assert.equal(validateFilm({ ...film, year: 1966.5 }), 'year must be a whole number')
  })

  test('rating is not a number', () => {
    assert.equal(validateFilm({ ...film, rating: 'good' }), 'rating must be a number')
  })

  test('director_id is missing', () => {
    assert.equal(
      validateFilm({ ...film, director_id: undefined }),
      'director_id must be a whole number'
    )
  })
})
```

- `{ ...film, title: undefined }` is a copy of the good film with one field changed: each test breaks one thing.
- The function gives the message as a string, or `undefined` when the film is fine.

Create `practice/5-20/src/validate.js` with an empty function, and run the tests:

```js
export function validateFilm(film) {}
```

```bash
npm test -- practice/5-20
```

Two tests pass, since an empty function gives `undefined`, and the rest fail. The output is long, but the top of
it is an overview: each test, and a summary of how many passed:

```text
▶ validateFilm
  ✔ a film with every field is fine
  ✔ rating may be left out
  ✖ no body at all
  ✖ title is missing, or empty
  ✖ year is not a whole number
  ✖ rating is not a number
  ✖ director_id is missing
✖ validateFilm
ℹ tests 7
ℹ suites 1
ℹ pass 2
ℹ fail 5
```

Below it, each failing test is shown again, with the value it expected and the one it got.

## 2. validateFilm()

Now write the function, one check at a time, and run the tests after each one. Each check that you add makes one
more test pass, so the output shows how far you have come. A check that finds a fault returns its message at once:
the first fault found is the one reported, and the film is fine only when it gets through every check.

1. Start with the body itself. Put this check in `validateFilm()`, and run the tests again:

   ```js
   export function validateFilm(film) {
     if (typeof film !== 'object' || film === null) {
       return 'The body must be a JSON object'
     }
   }
   ```

   ```bash
   npm test -- practice/5-20
   ```

   "no body at all" passes now: `pass 3`, `fail 4`. `typeof null` is `'object'` in JavaScript, which is why `null`
   is checked by itself.

2. Add a check for each test that still fails, in the order of the tests, and run the tests after each one. Each
   check is an `if` that returns the message the test expects:

   | Test | Check | Hint |
   |---|---|---|
   | title is missing, or empty | `'title is required'` | Check that it is a string first; `title.trim()` then removes the spaces, so a title of only spaces is empty too. |
   | year is not a whole number | `'year must be a whole number'` | `Number.isInteger()` is true only for a number without decimals: `'1966'` is a string and not a number. |
   | rating is not a number | `'rating must be a number'` | `rating` may be left out, so check it only when it is there: `film.rating !== undefined && ...`. |
   | director_id is missing | `'director_id must be a whole number'` | As for `year`. |

3. When the last check is in, all seven tests pass: `pass 7`, `fail 0`. End the function with `return undefined`.
   A function without a `return` gives `undefined` anyway, but written out it says that the film got through every
   check and is fine.

If a test that passed starts to fail, the new check is too strict: "rating may be left out" fails if `rating` is
checked also when it is not there.

<details>
<summary>A solution: <code>validateFilm()</code> in <code>practice/5-20/src/validate.js</code></summary>

```js
/** True for a string with something in it other than spaces. */
function isText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * Check the body of a POST or PUT of a film.
 * @param {unknown} film the body, as JSON gave it
 * @returns {string|undefined} an error message, or undefined when the film is fine
 */
export function validateFilm(film) {
  if (typeof film !== 'object' || film === null) {
    return 'The body must be a JSON object'
  }
  if (!isText(film.title)) {
    return 'title is required'
  }
  if (!Number.isInteger(film.year)) {
    return 'year must be a whole number'
  }
  if (film.rating !== undefined && typeof film.rating !== 'number') {
    return 'rating must be a number'
  }
  if (!Number.isInteger(film.director_id)) {
    return 'director_id must be a whole number'
  }
  return undefined
}
```

</details>

When you are done, every test passes. Run them once more before you go on:

```bash
npm test -- practice/5-20
```

```text
ℹ tests 7
ℹ suites 1
ℹ pass 7
ℹ fail 0
```

## 3. The routes answer 400

The three bad requests at the end of 5-20 all gave 500. `validateFilm()` catches the first two, since they are about
the body alone. The third, director 42, passes it: 42 is a whole number, and only the database can tell whether
director 42 exists.

### 3.1 getDirector()

With `getDirector(id)` the route can ask the database whether the director exists before it saves the film. The
function gives the director with the id, or `undefined` when there is none, in the same way as `getFilm(id)`. It is
SQL, so it goes in `film.js`, and `validateFilm()` stays a function that is tested without a database.

Start from this frame in `practice/5-20/src/film.js`, and put it next to `getFilm(id)`:

```js
/**
 * The director with the id, or undefined if there is none.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
export async function getDirector(id) {
  // Select the director with the id, with a placeholder ? in the SQL
  // The rows come as an array: return the first one, which is undefined when the array is empty
}
```

If you did the optional 4-50, you have the function already: copy it from `practice/4-40/src/film.js`.

<details>
<summary>A solution: <code>getDirector()</code> in <code>practice/5-20/src/film.js</code></summary>

```js
/**
 * The director with the id, or undefined if there is none.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
export async function getDirector(id) {
  const [rows] = await pool.query('SELECT * FROM director WHERE id = ?', [id])
  return rows[0]
}
```

</details>

### 3.2 filmError()

The client sends the film as JSON in the body of the request, and the route gets it as `req.body`. Before the route
saves it, the film must pass two checks:

1. The body is a film: `validateFilm()` gives no message.
2. The director exists: `getDirector(film.director_id)` finds it. The foreign key from 3-10 lets the database save a
   film only when its director is in the table `director`, so without this check the `INSERT` fails with a 500.

`POST` and `PUT` need the same two checks, so they go in one function, `filmError()`, in
`practice/5-20/src/api.js`. It gives the message of the first check that fails, or `undefined` when the film can be
saved.

1. At the top of the file, add `getDirector` to the import from `./film.js` that you have, and import
   `validateFilm`:

   ```js
   import { validateFilm } from './validate.js'
   ```

2. Add the function above the routes:

   ```js
   /** What is wrong with a film in the body, or undefined when it can be saved. */
   async function filmError(film) {
     const error = validateFilm(film)
     if (error) {
       return error
     }
     if (!(await getDirector(film.director_id))) {
       return `Director ${film.director_id} not found`
     }
     return undefined
   }
   ```

The body is checked first, so `getDirector()` is only asked about a `director_id` that is a whole number. A director
that does not exist is a 400, not a 404: the URL is fine, it is the body that points to something that is not there.

### 3.3 POST and PUT

Call `filmError()` in both routes, before the film is saved: once `addFilm()` or `updateFilm()` has run, the database
has already got the bad film. In `POST` the check comes first, and in `PUT` right after the check of the id. The new
lines are marked:

```js
router.post('/films', async (req, res) => {
  const error = await filmError(req.body) // new
  if (error) { // new
    return res.status(400).json({ error }) // new
  } // new
  const id = await addFilm(req.body)
  res.location(`/api/films/${id}`)
  res.status(201).json(await getFilm(id))
})

router.put('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const error = await filmError(req.body) // new
  if (error) { // new
    return res.status(400).json({ error }) // new
  } // new
  const found = await updateFilm(id, req.body)
  if (found === 0) {
    return res.status(404).json({ error: `Film ${id} not found` })
  }
  res.json(await getFilm(id))
})
```

`{ error }` is short for `{ error: error }`.

### 3.4 Send the three requests again

Start the server again, or restart it if it is running, in a terminal of its own:

```bash
npm run film-api
```

Send the three bad requests from the end of 5-20 from another terminal, one at a time, with `PORT` set there as in
5-20:

```bash
export PORT=3000
```

#### No body at all

```bash
curl -s -X POST localhost:$PORT/api/films
```

```text
{"error":"The body must be a JSON object"}
```

#### No title

```bash
curl -s -X POST -H 'Content-Type: application/json' -d '{"year":1966,"director_id":3}' localhost:$PORT/api/films
```

```text
{"error":"title is required"}
```

#### A director that does not exist

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Nobody","year":2000,"director_id":42}' localhost:$PORT/api/films
```

```text
{"error":"Director 42 not found"}
```

All three were 500 at the end of 5-20, and now they are 400 with a message that says what is wrong. Add `-i` to one
of them to see the status 400. Try a `PUT` with a bad year too, and add a request that gives 400 to your `curl.sh`.

## Check and commit

If you did 4-50 and created films while you tried the routes, load `create.sql` again first, since its tests expect
that data:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run check
git add practice/5-20
git commit -m "5-30 Validate the input"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] The tests in `validate.test.js` pass.
- [ ] `POST` and `PUT` answer 400 and `{ "error": "..." }` for a missing title, a bad year, and a director that does not
  exist.
- [ ] A good film is still created and updated as before.
- [ ] You can say when the API answers 400, 404 and 500.

## Read more

- [Testing with Node.js](../doc/testing-with-node.md), the course's article on `node:test`.
- [A REST API](../doc/rest-api.md), the section "The status codes you need".
- `Number.isInteger()`, MDN: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isInteger
- 400 Bad Request, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/400
