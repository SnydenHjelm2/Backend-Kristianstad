<!-- article: mysql2.md -->
# Node.js with MariaDB: the mysql2 package

A back-end keeps its data in a database, and the code that answers requests reads and writes it. In Node.js, a
common package for MariaDB and MySQL is **mysql2**. This article is an introduction and a reference: what mysql2 is,
how you install it, and the handful of ideas you work with every day: a pool, a query with placeholders, what comes
back, the types, and the errors.

The examples query a table `film` (`id`, `title`, `year`, `rating`, with a unique `title`) in a database on
`localhost`. Use your own table,
or the one of your course: only the SQL changes.

## Background: MySQL, MariaDB and mysql2

MySQL was started in 1994 by two Swedes, David Axmark and Allan Larsson, and a Finn, Michael "Monty" Widenius, and
was first released in 1995 by their Swedish company MySQL AB. It is named after Widenius's daughter My. It became the
database of the early web. Sun bought MySQL AB in 2008, and Oracle bought Sun in 2010. Before that was done, in 2009,
Widenius started a free copy of MySQL, a *fork*, and named it after his younger daughter: **MariaDB**.

The two still speak the same protocol and mostly the same SQL, so one Node.js package works with both. **mysql2**,
by Andrey Sidorov, is fast, has promises (`async`/`await`), and has mostly the same API as the older package `mysql`.
Everything here works the same against MySQL.

## Install and connect

```bash
npm install mysql2
```

Import it from `mysql2/promise`, so each query gives a promise you can `await`; plain `mysql2` uses callbacks. Then
create a **pool**:

```js
import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  decimalNumbers: true
})
```

- **A pool or a connection.** `mysql.createConnection()` gives one connection, fine for a small script. A pool keeps
  a few open connections and lends one to each query, so a server can answer many requests at once without opening
  a new connection each time. It opens them when first needed, at most 10 unless you set `connectionLimit`.
- **One pool per app.** Create it in one module and export it; the rest of the code imports it.
- **The settings are not code.** Host, user and password differ between your computer and a server, and a password
  must never be committed. Keep them in a `.env` file that git ignores, with the names the code reads
  (`DB_HOST=localhost`, `DB_USER=...`), and start Node.js with `node --env-file=.env app.js`. 3306 is the port of
  MariaDB and MySQL when nothing else is said.
- **The pool connects when it is used.** A wrong password or port shows up on the first query, not when the pool is
  created.
- **A script ends the pool** with `await pool.end()`, or Node.js keeps waiting for more queries. A server keeps it.

## A query, and what comes back

```js
const [rows] = await pool.query('SELECT * FROM film WHERE year > ? ORDER BY year', [2000])
```

`query()` gives an array of two: the result, and a description of the columns. The `[rows]` keeps the first. What
the result is depends on the SQL.

**A `SELECT` gives rows:** an array of objects, one per row, with the columns as keys. No match gives an empty array;
a query for one id gives at most one row, so `rows[0]` is the row or `undefined`.

```text
[
  { id: 1, title: 'Spirited Away', year: 2001, rating: 8.6 },
  { id: 6, title: 'The Lunchbox', year: 2013, rating: 7.8 },
  { id: 5, title: 'Arrival', year: 2016, rating: 7.9 },
  { id: 4, title: 'Parasite', year: 2019, rating: 8.5 }
]
```

**An `INSERT`, `UPDATE` or `DELETE` gives a result object** instead of rows. This one is from an `UPDATE` that set a
rating to the value it already had:

```text
ResultSetHeader {
  fieldCount: 0,
  affectedRows: 1,
  insertId: 0,
  info: 'Rows matched: 1  Changed: 0  Warnings: 0',
  serverStatus: 2,
  warningStatus: 0,
  changedRows: 0
}
```

| Field | Says |
|---|---|
| `insertId` | the id the database gave a new row with `AUTO_INCREMENT` |
| `affectedRows` | how many rows the query found to change or delete: `0` means there was no such row |
| `changedRows` | for an `UPDATE`, how many rows really got a new value |

`affectedRows` is how an `UPDATE` or a `DELETE` by id knows that there was nothing there, which an API answers
with 404.

## Placeholders, and SQL injection

A value from the user goes in as a `?`, with the values in an array in the same order:

```js
await pool.query('UPDATE film SET rating = ? WHERE id = ?', [rating, id])
```

mysql2 escapes each value, so it can only ever be a value. Never paste the value into the SQL string:

```js
// Never: the value becomes part of the SQL
await pool.query(`SELECT * FROM film WHERE title = '${title}'`)
```

With `title` set to `' OR 1=1 -- `, that query gives every film: the input has changed what the SQL does. That is
**SQL injection**, one of the most common holes in web applications. With a placeholder, the SQL that is sent is:

```text
SELECT * FROM film WHERE title = '\' OR 1=1 -- '
```

A `?` takes a value, not a name. When a column or a sort order has to vary, pick the name from a list in your code,
never from the request.

`pool.execute()` takes the same arguments as `query()`, but sends the SQL and the values apart, as a *prepared
statement* that the server puts together. Both are safe; `query()` is the simpler. Pick one and use it throughout.

## Types: numbers that come back as text

`INT` columns come back as numbers, `VARCHAR` as strings and `DATETIME` as `Date` objects. `DECIMAL` is the
exception: without `decimalNumbers: true` it comes back as a string, `rating: '8.6'`, and `AVG()` gives `'8.45000'`.
mysql2 does it on purpose, since a `DECIMAL` can hold more digits than a JavaScript number. For ratings and prices of
normal size, set `decimalNumbers: true` on the pool.

## Errors

A query that fails throws, and `await` turns it into an exception. The error has a `code`, a number `errno`, and the
server's `message`:

| `code` | Means |
|---|---|
| `ECONNREFUSED` | no database answers at that host and port: it is not started, or the port is wrong |
| `ER_ACCESS_DENIED_ERROR` | wrong user or password |
| `ER_BAD_DB_ERROR`, `ER_DBACCESS_DENIED_ERROR` | no database with that name, or the user has no access to it |
| `ER_NO_SUCH_TABLE` | no table with that name |
| `ER_PARSE_ERROR` | the SQL has a syntax error |
| `ER_DUP_ENTRY` | a value that must be unique is already there |

```text
ER_DUP_ENTRY 1062 Duplicate entry 'Arrival' for key 'title'
```

Most of these are bugs: a server answers them with 500, logs the error, and never sends its text to the client.
`ER_DUP_ENTRY` is often the client's fault, and worth an answer of its own, such as 409.

## In a web server

- Keep the SQL in one module, with a function per query (`getFilm(id)`, `addFilm(film)`), and let the routes call
  those. The routes then deal with HTTP, the module with the database.
- A route that queries is `async`. In Express 5 an error thrown in an `async` route goes on to the error handler by
  itself; in Express 4 it must be caught and passed to `next()`.
- Catch only the errors you have a better answer for, such as `ER_DUP_ENTRY`, and let the rest through.

## Short reference

| Code | Does |
|---|---|
| `import mysql from 'mysql2/promise'` | the promise API |
| `mysql.createPool({ host, port, user, password, database })` | a pool of connections |
| `const [rows] = await pool.query(sql, values)` | a `SELECT`: an array of objects |
| `const [result] = await pool.query(sql, values)` | a write: `insertId`, `affectedRows` |
| `?` in the SQL, values in an array | placeholders, safe against injection |
| `pool.execute(sql, values)` | the same, as a prepared statement |
| `pool.format(sql, values)` | the SQL that would be sent, for debugging |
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
