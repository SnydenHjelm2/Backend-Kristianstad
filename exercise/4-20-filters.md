# 4-20 Filters in SQL: a WHERE built from the query string (optional, for VG)

*Optional, for VG.* The filters are the VG part of Assignment 1. Aiming for G, you can skip this exercise and go
on with Assignment 1 after 4-10; nothing later needs it.

`GET /api/films` gets filters: `?director_id=1` gives the films of one director, `?min_rating=8` the films with a
rating of 8 or more, `?search=aw` the films whose title contains the text, and they work together. The filtering is
done by the database, in the `WHERE` of one query, and you build that `WHERE` from the filters that are set.

The same filter, for products instead of films, is what Assignment 1 asks for VG.

You need the film API in `practice/4-10/` running against MariaDB. You change two files:

```
practice/
├── 3-30/
│   └── film.js    a new function, filterFilms()
└── 4-10/
    └── api.js     GET /films reads the filters
```

## Background: one query, the parts that are set

Each filter is a condition, and the conditions are joined with `AND`:

```sql
SELECT ... FROM film JOIN director ON film.director_id = director.id
WHERE film.director_id = ? AND film.rating >= ?
ORDER BY film.year, film.title
```

But a filter may be missing, and then its condition must be too. So the function builds the query from the filters
that are set: no filter gives no `WHERE`, and all the films. A value from the user still goes only into the values
of `pool.query()`, never into the SQL text, so the placeholders protect you against SQL injection.

## 1. The function: `filterFilms()`

Add `filterFilms()` at the end of `practice/3-30/film.js`. It starts with one filter, the director:

```js
/**
 * The films of a director, or all films, with their director, sorted by year.
 * @param {{ directorId?: number }} filter
 * @returns {Promise<object[]>}
 */
export async function filterFilms(filter = {}) {
  let sql = `
    SELECT film.id, film.title, film.year, film.rating, film.director_id, director.name AS director
    FROM film
    JOIN director ON film.director_id = director.id
  `
  const values = []
  if (filter.directorId !== undefined) {
    sql += ' WHERE film.director_id = ?'
    values.push(filter.directorId)
  }
  sql += ' ORDER BY film.year, film.title'
  const [rows] = await pool.query(sql, values)
  return rows
}
```

- `filter = {}` makes `filterFilms()` without an argument the same as no filters.
- The SQL is built in three parts: the `SELECT`, then a `WHERE` only when the filter is set, then the `ORDER BY`.
  The spaces at the start of `' WHERE '` and `' ORDER BY'` keep the words apart.
- `values` gets one value for each `?` in the SQL.
- The other functions in `film.js` do not change; the terminal program still uses them.

Try it from the root of your repo, with the director 1. The code in quotes can have several lines:

```bash
node --env-file=practice/3-30/.env --input-type=module -e "
  import { filterFilms } from './practice/3-30/film.js'
  console.log(await filterFilms({ directorId: 1 }))
  process.exit()"
```

Two films, both by Hayao Miyazaki. Try `{}` too: all six.

To see the query the function builds, add `console.log(sql, values)` before `pool.query()` for a while.

### 1.1 More filters: a list of conditions

A second filter, the rating, gives a problem: which of the two writes `WHERE`, and which writes `AND`? It depends on
which filters are set. The way out is to collect the conditions first, and write the `WHERE` once, at the end. Two
arrays grow side by side:

- `where` gets the conditions, as text that *you* write: `'film.rating >= ?'`.
- `values` gets the values from the user, one for each `?`: `8`.

Replace the first version with this one. It does the same as before, with the director only:

```js
/**
 * The films that match the filter, with their director, sorted by year. A filter that is not set does not limit
 * the films, so filterFilms({}) gives all of them.
 * @param {{ directorId?: number, minRating?: number, search?: string }} filter
 * @returns {Promise<object[]>}
 */
export async function filterFilms(filter = {}) {
  const where = []
  const values = []
  if (filter.directorId !== undefined) {
    where.push('film.director_id = ?')
    values.push(filter.directorId)
  }
  let sql = `
    SELECT film.id, film.title, film.year, film.rating, film.director_id, director.name AS director
    FROM film
    JOIN director ON film.director_id = director.id
  `
  if (where.length > 0) {
    sql += ' WHERE ' + where.join(' AND ')
  }
  sql += ' ORDER BY film.year, film.title'
  const [rows] = await pool.query(sql, values)
  return rows
}
```

- `where.join(' AND ')` puts the conditions together: `film.director_id = ?` for one condition, and
  `film.director_id = ? AND film.rating >= ?` for two.
- Run it as before: the same two films for `{ directorId: 1 }`, all six for `{}`.
- This is the code the VG filter of Assignment 1 needs: a list of conditions that grows with the filters.

### 1.2 The rating and the search

Add the two other filters yourself, each with an `if` before the `let sql`, in the same way as the director:

- `minRating`: the films with a `rating` of that number or more (`>=`).
- `search`: the films whose `title` contains the text, with `LIKE` as `searchFilms()` does. The `%` around the text
  goes into the value, not into the SQL.

<details>
<summary>A solution: the rating</summary>

```js
  if (filter.minRating !== undefined) {
    where.push('film.rating >= ?')
    values.push(filter.minRating)
  }
```

</details>

<details>
<summary>A solution: the search</summary>

```js
  if (filter.search !== undefined) {
    where.push('film.title LIKE ?')
    values.push(`%${filter.search}%`)
  }
```

</details>

Try the filters as in section 1, alone and together. Change the object in `filterFilms()`:

- `{ search: 'aw' }`: Spirited Away and Wild Strawberries, the two titles with "aw" in them.
- `{ directorId: 1, search: 'aw' }`: only Spirited Away, since both conditions must hold.
- `{ minRating: 8 }`: four films, the ones rated 8.1 or 8.6.

## 2. The route

The function is ready; now the API gets to use it. Open the router of your film API, `practice/4-10/api.js`. There
`GET /films` answers with all films, or with the films that `searchFilms()` finds. Now it reads the filters from
the query string, checks them, and lets `filterFilms()` do the rest.

First the import at the top: the router no longer needs `getFilms()` and `searchFilms()`, since `filterFilms()` does
both. They stay in `film.js`, where the terminal program still uses them:

```js
import { filterFilms, getFilm, getDirectors } from '../3-30/film.js'
```

Then replace the whole `GET /films` route with this one:

```js
router.get('/films', async (req, res) => {
  const { director_id, min_rating, search } = req.query
  const filter = {}
  if (director_id !== undefined) {
    filter.directorId = toId(director_id)
    if (filter.directorId === undefined) {
      return res.status(400).json({ error: 'director_id must be a whole number' })
    }
  }
  if (search !== undefined) {
    filter.search = search
  }
  res.json(await filterFilms(filter))
})
```

- The names in the query string have `_`, as the columns; the keys of `filter` are written as JavaScript names.
- A filter that is not in the URL is `undefined`, is not put in `filter`, and so does not limit the films.
- A `director_id` that is not a whole number is wrong input: 400 Bad Request.
- `search` is any text; it needs no check, since it only becomes a value. `?search=aw` now goes through
  `filterFilms()` too, so its films have `director` with the name, as all the others.

### 2.1 The rating

Add `min_rating` to the route, as one more `if` after the one for `director_id`, before the one for `search`. It is
a number with decimals, so `toId()` does not fit: turn it into a number with `Number()`, and answer 400 with
`min_rating must be a number` when that gives `NaN`, or when the value is empty (`Number('')` is `0`).

```js
  if (min_rating !== undefined) {
    // Put the value as a number in filter.minRating
    // Empty, or not a number? Then answer 400 with the error message, and return
  }
```

<details>
<summary>A solution</summary>

```js
  if (min_rating !== undefined) {
    filter.minRating = Number(min_rating)
    if (min_rating === '' || Number.isNaN(filter.minRating)) {
      return res.status(400).json({ error: 'min_rating must be a number' })
    }
  }
```

</details>

## 3. Try it

Load the data again and restart the server:

```bash
mariadb -u student -pP@ssw0rd film < practice/3-10/create.sql
node --env-file=practice/3-30/.env practice/4-10/app.js
```

### 3.1 One filter

The films with a rating of 8.5 or more:

```bash
curl "http://localhost:3000/api/films?min_rating=8.5"
```

```text
[{"id":1,"title":"Spirited Away","year":2001,"rating":8.6,"director_id":1,"director":"Hayao Miyazaki"}]
```

### 3.2 Two filters together

The films by director 2 with a rating of 7.5 or more. Put the URL in quotes: without them, bash takes the `&` as the
end of the command.

```bash
curl "http://localhost:3000/api/films?director_id=2&min_rating=7.5"
```

```text
[{"id":4,"title":"Little Women","year":2019,"rating":7.8,"director_id":2,"director":"Greta Gerwig"}]
```

Greta Gerwig has two films, and five films have a rating of 7.5 or more; only one film is both. Try also:

- `?director_id=1&search=tot`: My Neighbor Totoro.
- `?director_id=99`: `[]`. A filter that matches nothing is not an error.
- `?director_id=one` and `?min_rating=high`: 400 with an error.
- No filter: all six films.

## 4. Try an SQL injection

`search` goes straight from the URL to the database. Try an SQL injection in it, a `'` that ends the text and a
condition that is always true. `--data-urlencode` writes the spaces and the `'` in the URL for you:

```bash
curl --get --data-urlencode "search=' OR 1=1 -- " http://localhost:3000/api/films
```

The URL that curl sends is `http://localhost:3000/api/films?search=%27%20OR%201%3D1%20--%20`, with `%27` for the
`'`, `%20` for a space and `%3D` for the `=`. You can open it in your browser too.

### 4.1 The injection that does not work

An injection that worked would give all six films, since `1=1` is true for every row. You get this instead:

```text
[]
```

No film has `' OR 1=1 -- ` in its title, so nothing matches.

### 4.2 What the attacker hoped for, and what happened

Had the code pasted the text into the SQL, `` `... WHERE film.title LIKE '%${search}%'` ``, the database would have
got this:

```sql
SELECT ... WHERE film.title LIKE '%' OR 1=1 -- %' ORDER BY film.year, film.title
```

The `'` ends the text, `OR 1=1` is true for every row, and `--` makes the rest of the line a comment: all films.

With the placeholder, the driver turns the value into one text before it reaches the database. It puts a `\` before
the `'`, so the `'` is a letter in the text and does not end it:

```sql
SELECT ... WHERE film.title LIKE '%\' OR 1=1 -- %' ORDER BY film.year, film.title
```

The whole of `' OR 1=1 -- ` is now a part of the title to look for. The SQL text has only the parts you wrote
yourself, `film.title LIKE ?`, whatever the user sends.

## Check and commit

```bash
npm run check
git add practice/3-30/film.js practice/4-10/api.js
git commit -m "4-20 Filters in SQL"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `?director_id`, `?min_rating` and `?search` filter the films, alone and together.
- [ ] A filter that matches nothing gives `[]`, and a wrong value gives 400 with an error.
- [ ] Every value from the query string goes into `values`, never into the SQL text.
- [ ] You can say what the SQL looks like with no filter, one filter and two filters.

<details>
<summary><code>ER_PARSE_ERROR</code>, <code>You have an error in your SQL syntax</code></summary>

The query that was built is not valid SQL. Log it with `console.log(sql, values)` and read it: a missing space
between the parts, `WHERE` twice, or the conditions joined with `,` instead of `' AND '`.

</details>

<details>
<summary>The filter does nothing: all the films come back</summary>

The filter never reaches `filterFilms()`. Check that the name in the URL is the one the route reads (`min_rating`,
not `minRating`), and that the key in `filter` is the one the function reads (`minRating`).

</details>

<details>
<summary>The wrong films come back</summary>

The `?` and the values do not match: one is missing, or they are in another order. Push to `where` and `values` in
the same `if`, one of each.

</details>

## Challenge

Add `?sort=title`, `?sort=year` or `?sort=rating` to the films. A column name cannot be a `?`, since a placeholder is
always a value: check the name against a list of the allowed ones, and answer 400 for any other. That list is what
keeps `?sort=1; DROP TABLE film` out of the SQL.

## Read more

- `WHERE` and its operators, `AND`, `>=` and `LIKE`: https://mariadb.com/docs/server/reference/sql-statements/data-manipulation/selecting-data/select
- Template literals, the `${...}` in a string: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals
- `req.query` in Express 5: https://expressjs.com/en/5x/api.html#req.query
- OWASP, SQL injection prevention: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
