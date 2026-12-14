# 5-40 PATCH: change only some fields (optional)

*Optional.* Assignment 2 asks for `PATCH` for VG; this exercise shows how, on the films.

A `PUT` replaces the whole film, so the client must send every field even to change one. A `PATCH` sends only what
changes: `{ "rating": 8.7 }`. In this exercise the API gets `PATCH /api/films/:id`, with an `UPDATE` built from the
fields that are in the body.

You need 5-30 done. When you are done, these files are changed:

```
practice/5-20/
├── src/
│   ├── validate.js        validateFilmPatch(film), new
│   ├── validate.test.js   its tests, given
│   ├── film.js            patchFilm(id, fields), new
│   └── api.js             the route PATCH /films/:id
└── curl.sh                a PATCH request
```

## Background: an UPDATE built from the body

`PUT` always runs the same SQL, with every column. A `PATCH` with only a rating needs:

```sql
UPDATE film SET rating = ? WHERE id = ?
```

and with a title and a year:

```sql
UPDATE film SET title = ?, year = ? WHERE id = ?
```

So the `SET` is built from the fields that are there, as the `WHERE` of the filters in 4-20: a list of parts and a
list of values. The names of the columns come from a list in the code, never from the body. A key in the body that
is not a column is not used, and nothing the client sends ends up in the SQL string itself; the values still go
through `?`.

## 1. The tests

The tests go in the same file as the ones for `validateFilm()`. How a test file is built is in
[Testing with Node.js](../doc/testing-with-node.md).

1. In `practice/5-20/src/validate.test.js`, add `validateFilmPatch` to the import at the top:

   ```js
   import { validateFilm, validateFilmPatch } from './validate.js'
   ```

2. Add these tests last in the file:

   ```js
   describe('validateFilmPatch', () => {
     test('one field is enough', () => {
       assert.equal(validateFilmPatch({ rating: 8.7 }), undefined)
     })

     test('no field to change', () => {
       const error = 'Nothing to change: give title, year, rating or director_id'
       assert.equal(validateFilmPatch({}), error)
       assert.equal(validateFilmPatch({ colour: 'red' }), error)
     })

     test('a field that is there is checked', () => {
       assert.equal(validateFilmPatch({ title: '' }), 'title must not be empty')
       assert.equal(validateFilmPatch({ year: 'old' }), 'year must be a whole number')
       assert.equal(validateFilmPatch({ director_id: 1.5 }), 'director_id must be a whole number')
     })
   })
   ```

3. Add an empty function to `practice/5-20/src/validate.js`, below `validateFilm()`. Without it the import fails,
   and then not a single test in the file runs, not even the ones for `validateFilm()`:

   ```js
   export function validateFilmPatch(film) {}
   ```

Run the tests:

```bash
npm test -- practice/5-20
```

The tests of `validateFilm()` still pass. Of the new ones, only "one field is enough" passes, since an empty function
gives `undefined`:

```text
▶ validateFilmPatch
  ✔ one field is enough
  ✖ no field to change
  ✖ a field that is there is checked
✖ validateFilmPatch
ℹ tests 10
ℹ suites 2
ℹ pass 8
ℹ fail 2
```

## 2. validateFilmPatch()

`validateFilmPatch()` checks the body of a `PATCH`. It has the same checks as `validateFilm()`, with two
differences: a field is checked only when it is there, and at least one of the four fields must be there. A `PATCH`
with nothing to change is a bad request.

Fill in this frame in `practice/5-20/src/validate.js`, one check at a time, and run the tests after each one:

```js
/**
 * Check the body of a PATCH of a film: only the fields that are there, and at least one of them.
 * @param {unknown} film the body, as JSON gave it
 * @returns {string|undefined} an error message, or undefined when the change is fine
 */
export function validateFilmPatch(film) {
  // The body must be an object, as in validateFilm()
  // At least one of title, year, rating and director_id must be there
  // Each field that is there is checked: title not empty, year and director_id whole numbers, rating a number
  return undefined
}
```

`isText()` from `validateFilm()` is in the same file, so you can use it for the title. A field is "there" when it is
not `undefined`: `title !== undefined && ...`. The messages are the ones the tests expect.

<details>
<summary>A solution: <code>validateFilmPatch()</code> in <code>practice/5-20/src/validate.js</code></summary>

```js
/**
 * Check the body of a PATCH of a film: only the fields that are there, and at least one of them.
 * @param {unknown} film the body, as JSON gave it
 * @returns {string|undefined} an error message, or undefined when the change is fine
 */
export function validateFilmPatch(film) {
  if (typeof film !== 'object' || film === null) {
    return 'The body must be a JSON object'
  }
  const { title, year, rating, director_id } = film
  if ([title, year, rating, director_id].every((value) => value === undefined)) {
    return 'Nothing to change: give title, year, rating or director_id'
  }
  if (title !== undefined && !isText(title)) {
    return 'title must not be empty'
  }
  if (year !== undefined && !Number.isInteger(year)) {
    return 'year must be a whole number'
  }
  if (rating !== undefined && typeof rating !== 'number') {
    return 'rating must be a number'
  }
  if (director_id !== undefined && !Number.isInteger(director_id)) {
    return 'director_id must be a whole number'
  }
  return undefined
}
```

</details>

When you are done, every test passes:

```bash
npm test -- practice/5-20
```

```text
ℹ tests 10
ℹ suites 2
ℹ pass 10
ℹ fail 0
```

## 3. patchFilm()

`patchFilm(id, fields)` runs the `UPDATE` with only the fields that are in the body, as the background shows. It
gives the route the number of rows it found, as `updateFilm()` does: 0 when there is no film with that id, so the
route can answer 404.

Add it to `practice/5-20/src/film.js`, below `updateFilm()`:

```js
/**
 * Change only the fields that are in the object, and give the number of rows it found: 0 when there is no film
 * with that id.
 * @param {number} id
 * @param {object} fields some of title, year, rating and director_id
 * @returns {Promise<number>}
 */
export async function patchFilm(id, fields) {
  const set = []
  const values = []
  for (const column of ['title', 'year', 'rating', 'director_id']) {
    if (fields[column] !== undefined) {
      set.push(`${column} = ?`)
      values.push(fields[column])
    }
  }
  values.push(id)
  const [result] = await pool.query(`UPDATE film SET ${set.join(', ')} WHERE id = ?`, values)
  return result.affectedRows
}
```

- The loop goes over the columns in the code, not over the keys of the body.
- The id is the last value, since its `?` is the last one in the SQL.
- `validateFilmPatch()` has made sure that `set` is never empty.

## 4. The route

The route `PATCH /films/:id` checks the same things as `PUT`, in the same order. It cannot use `filmError()` from
5-30, since that one checks a whole film and always asks for the director. A `PATCH` asks for the director only when
`director_id` is in the body.

1. At the top of `practice/5-20/src/api.js`, add `patchFilm` to the import from `./film.js`, and
   `validateFilmPatch` to the import from `./validate.js`:

   ```js
   import { validateFilm, validateFilmPatch } from './validate.js'
   ```

2. Fill in this frame, below the route `PUT`:

   ```js
   router.patch('/films/:id', async (req, res) => {
     // A bad id: 400, as in PUT
     // A bad body, from validateFilmPatch(): 400
     // director_id in the body, but no such director: 400
     // Change the film with patchFilm(); nothing found: 404
     // Otherwise answer with the film as it is now
   })
   ```

<details>
<summary>A solution: the route in <code>practice/5-20/src/api.js</code></summary>

```js
router.patch('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const error = validateFilmPatch(req.body)
  if (error) {
    return res.status(400).json({ error })
  }
  if (req.body.director_id !== undefined && !(await getDirector(req.body.director_id))) {
    return res.status(400).json({ error: `Director ${req.body.director_id} not found` })
  }
  const found = await patchFilm(id, req.body)
  if (found === 0) {
    return res.status(404).json({ error: `Film ${id} not found` })
  }
  res.json(await getFilm(id))
})
```

</details>

## 5. Try the route

Start the server, or restart it if it is running, in a terminal of its own:

```bash
npm run film-api
```

Send the requests from another terminal, one at a time, with `PORT` set there as in 5-20:

```bash
export PORT=3000
```

### 5.1 Only the rating

```bash
curl -s -X PATCH -H 'Content-Type: application/json' -d '{"rating":8.7}' localhost:$PORT/api/films/1
```

```text
{"id":1,"title":"Spirited Away","year":2001,"rating":8.7,"director_id":1}
```

The rating is changed, and the other fields are as they were.

### 5.2 Nothing to change

```bash
curl -s -X PATCH -H 'Content-Type: application/json' -d '{}' localhost:$PORT/api/films/1
```

```text
{"error":"Nothing to change: give title, year, rating or director_id"}
```

### 5.3 A bad year

```bash
curl -s -X PATCH -H 'Content-Type: application/json' -d '{"year":"old"}' localhost:$PORT/api/films/1
```

```text
{"error":"year must be a whole number"}
```

### 5.4 A film that does not exist

```bash
curl -s -X PATCH -H 'Content-Type: application/json' -d '{"rating":5}' localhost:$PORT/api/films/42
```

```text
{"error":"Film 42 not found"}
```

The first answers 200, the next two 400, and the last 404; add `-i` to see the status. Add the `PATCH` of the rating
to your `curl.sh`.

## Check and commit

If you did 4-50, its tests read the same database and expect the data of `create.sql`. Load it again first:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run check
git add practice/5-20
git commit -m "5-40 PATCH"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `PATCH /api/films/1` with `{ "rating": 8.7 }` changes the rating and nothing else.
- [ ] A body with nothing to change, or a bad value, gives 400; a film that does not exist gives 404.
- [ ] You can say why the column names in the SQL do not come from the body.

## Read more

- `PATCH`, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH
