<!-- article: mysql2.md -->
# Node.js with MariaDB: the mysql2 package

A back-end keeps its data in a database, and the code that answers requests has to read and write it. This article
shows how a Node.js program talks to MariaDB, or MySQL, with the package **mysql2**: the settings, a pool of
connections, a query with values, what comes back from a `SELECT` and from an `INSERT`, the errors, and how it fits in
an Express app.

The examples use a database `film` on `localhost`, with a table `film` of six films, and the user `student` with the
password `student`. Use your own database, or the one of your course. The table, and an `INSERT` of six films such as
`('Spirited Away', 2001, 8.6)`:

```sql
CREATE TABLE film (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL UNIQUE,
  year INT NOT NULL,
  rating DECIMAL(3, 1)
);
```

## Background: MySQL, MariaDB and mysql2

MySQL was started in 1994 by two Swedes, David Axmark and Allan Larsson, and a Finn, Michael "Monty" Widenius, and
was first released in 1995 by their Swedish company MySQL AB. It is named after Widenius's daughter My. It became the
database of the early web. Sun bought MySQL AB in 2008, and Oracle bought Sun in 2010. Before that was done, in 2009,
Widenius started a free copy of MySQL, a *fork*, and named it after his younger daughter: **MariaDB**.

The two still speak the same protocol and mostly the same SQL, so one Node.js package works with both. **mysql2**,
by Andrey Sidorov, is a common choice: fast, with promises (`async`/`await`), and with mostly the same API as the older
package `mysql`. Everything in this article works the same against MySQL.

## Install

In a project of your own, with `"type": "module"` in `package.json` so that `import` and a top-level `await` work:

```bash
npm init -y
npm pkg set type=module
npm install mysql2
```

## The settings in .env

The address of the database, the user and the password are settings, not code: they differ between your computer,
a test server and production, and a password must never be committed. Keep them in a file `.env`:

```text
DB_HOST=localhost
DB_PORT=3306
DB_USER=student
DB_PASSWORD=student
DB_NAME=film
```

Add `.env` to `.gitignore`, and commit a `.env.example` with the same names and no real password. Node.js reads the
file when you start it with `--env-file`, and the values are in `process.env`:

```bash
node --env-file=.env list.js
```

3306 is the port of MariaDB and MySQL when nothing else is said.

## A pool of connections

Create the connection in a module of its own, `src/database.js`, that the rest of the code imports:

```js
// One pool of connections to the database, shared by the whole app. The settings come from .env.
import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  decimalNumbers: true
})

export default pool
```

- Import from `mysql2/promise`, so that each query gives a promise you can `await`. Plain `mysql2` uses callbacks.
- A **pool** keeps a few open connections and lends one to each query. A web server answers many requests at once,
  and opening a new connection for each is slow; one single connection would make them wait in line. The pool opens
  connections when they are first needed, at most 10 unless you set `connectionLimit`.
- `decimalNumbers: true` is explained under "Numbers that come back as text" below.

`mysql.createConnection()` gives one connection instead. It is fine for a small script; in a server, use the pool.

## A first query

A script `list.js`, next to `src/`:

```js
import pool from './src/database.js'

const [rows] = await pool.query('SELECT * FROM film ORDER BY id')
console.log(rows)
await pool.end()
```

`query()` gives an array of two: the rows, and a description of the columns. You almost always want only the rows,
so the `[rows]` takes the first and leaves the other. Each row is an object, with the columns as keys:

```text
[
  { id: 1, title: 'Spirited Away', year: 2001, rating: 8.6 },
  { id: 2, title: 'The Godfather', year: 1972, rating: 9.2 },
  ...
]
```

The last line ends the pool: without it Node.js keeps waiting for more queries. A server never ends it.

## Values with placeholders

A query almost always has a value from the user in it: an id from the URL, a word to search for. Put a `?` where the
value goes, and the values in an array, in the same order:

```js
const [rows] = await pool.query('SELECT * FROM film WHERE id = ?', [id])
```

```js
const [rows] = await pool.query(
  'SELECT * FROM film WHERE title LIKE ? AND rating >= ? ORDER BY rating DESC',
  [`%${search}%`, minRating]
)
```

mysql2 escapes each value before it goes into the SQL. Never build the SQL with the value pasted into the string:

```js
// Never: the value becomes part of the SQL
const [rows] = await pool.query(`SELECT * FROM film WHERE title = '${title}'`)
```

With `title` set to `' OR 1=1 -- `, that query gives every film: the value has changed what the SQL does. That is
**SQL injection**, one of the most common holes in a web application. With a `?` the same value is only text, and
the query looks for a film with that odd title:

```text
SELECT * FROM film WHERE title = '\' OR 1=1 -- '
```

A `?` takes a value, not a name: a column or a table name cannot be a placeholder. When the name has to vary, as in
a sort order chosen by the user, pick it from a list of names in your code.

## One row, or none

`WHERE id = ?` gives an array of at most one row. `rows[0]` is the row, or `undefined` when there was none: that is
how a route knows to answer 404.

## INSERT, UPDATE and DELETE

A query that writes gives no rows. The first element is a result object instead:

```js
const [result] = await pool.query(
  'INSERT INTO film (title, year, rating) VALUES (?, ?, ?)',
  ['Persona', 1966, 8.1]
)
console.log(result.insertId)   // 7
```

| Field | Says |
|---|---|
| `insertId` | the id the database gave the new row, with `AUTO_INCREMENT` |
| `affectedRows` | how many rows the query found to change or delete: `0` means there was no such row |
| `changedRows` | for an `UPDATE`, how many rows really got a new value |

`affectedRows` is how a `PUT` or a `DELETE` knows to answer 404:

```js
const [result] = await pool.query('DELETE FROM film WHERE id = ?', [id])
if (result.affectedRows === 0) {
  // there was no film with that id
}
```

## Numbers that come back as text

Without `decimalNumbers: true`, a `DECIMAL` column comes back as a string:

```text
[ { id: 1, title: 'Spirited Away', year: 2001, rating: '8.6' } ]
```

mysql2 does it on purpose: a `DECIMAL` can hold more digits than a JavaScript number, and a string loses none.
The same goes for `AVG()` and `SUM()`, which give `'8.45000'`. For ratings and prices of normal size a number is what
you want, so set `decimalNumbers: true` on the pool. `INT` columns and `COUNT(*)` are numbers either way.

## query() or execute()

`pool.execute()` takes the same arguments and gives the same rows, but sends the SQL and the values apart, as a
*prepared statement*. Both are safe against injection; `query()` is the simpler one. Pick one and use it throughout.

## Errors

A query that fails throws, and `await` turns it into an exception you can catch. The error has a `code` to test:

| `code` | Means |
|---|---|
| `ECONNREFUSED` | no database answers at that host and port: it is not started, or the port is wrong |
| `ER_ACCESS_DENIED_ERROR` | wrong user or password |
| `ER_BAD_DB_ERROR`, `ER_DBACCESS_DENIED_ERROR` | no database with that name, or the user has no access to it |
| `ER_NO_SUCH_TABLE` | no table with that name: the SQL to create it was not run |
| `ER_PARSE_ERROR` | the SQL has a syntax error |
| `ER_DUP_ENTRY` | a value that must be unique is already there |

```text
ER_DUP_ENTRY | Duplicate entry 'Arrival' for key 'title'
```

The first two show up on the first query, not when the pool is created: a pool connects only when it is used.

Most of these are bugs, and the right answer to the client is 500, with the error logged on the server and never
sent to the client. `ER_DUP_ENTRY` is often the client's fault, and worth its own answer.

## In an Express app

Keep the SQL in one module, `src/film.js`, with a function per query, and let the routes call it:

```js
import pool from './database.js'

export async function getFilm (id) {
  const [rows] = await pool.query('SELECT * FROM film WHERE id = ?', [id])
  return rows[0]
}
```

```js
app.get('/api/films/:id', async (req, res) => {
  const film = await getFilm(Number(req.params.id))
  if (!film) {
    return res.status(404).json({ error: `Film ${req.params.id} not found` })
  }
  res.json(film)
})

app.post('/api/films', async (req, res) => {
  try {
    const id = await addFilm(req.body)
    res.location(`/api/films/${id}`)
    res.status(201).json(await getFilm(id))
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: `There is already a film called ${req.body.title}` })
    }
    throw error
  }
})
```

- The routes are `async`, and in Express 5 a query that throws goes on to the error handler by itself, which answers
  500.
- The `POST` catches only the error it has an answer for, and throws the rest on.
- The new film is read back with `getFilm()`, so the answer has its id and every column.

## Short reference

| Code | Does |
|---|---|
| `import mysql from 'mysql2/promise'` | the promise API |
| `mysql.createPool({ host, port, user, password, database })` | a pool of connections |
| `const [rows] = await pool.query(sql, values)` | a `SELECT`: an array of objects |
| `const [result] = await pool.query(sql, values)` | a write: `insertId`, `affectedRows` |
| `?` in the SQL, values in an array | placeholders, safe against injection |
| `pool.execute(sql, values)` | the same as a prepared statement |
| `decimalNumbers: true` | `DECIMAL` as numbers, not strings |
| `error.code` | what went wrong: `ER_DUP_ENTRY`, `ECONNREFUSED` |
| `await pool.end()` | close the pool, so a script ends |

## Read more

- mysql2, the documentation: https://sidorares.github.io/node-mysql2/docs
- mysql2, the source and README: https://github.com/sidorares/node-mysql2
- MariaDB, the SQL reference: https://mariadb.com/kb/en/sql-statements/
- The history of MySQL: https://en.wikipedia.org/wiki/MySQL
- The history of MariaDB: https://en.wikipedia.org/wiki/MariaDB
- SQL injection, OWASP: https://owasp.org/www-community/attacks/SQL_Injection
- `--env-file` in Node.js: https://nodejs.org/api/cli.html#--env-fileconfig
