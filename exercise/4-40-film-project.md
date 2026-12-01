# 4-40 The film project: one directory, as in Assignment 1 (optional)

*Optional.* Assignment 1 is one project in one directory: the database, the terminal program and the server side by
side, with your own modules in `src/`. You have written all those parts for the films already, but in a directory
each. In this exercise you put them together in one directory, shaped exactly as Assignment 1. Nothing new is
written; you copy, change the imports and run. Do it if you want to see the whole before you start on the assignment.

You need 3-30, 3-35 and 4-10 done (and 4-20, if you did it), and MariaDB running. When you are done, this directory
is new:

```
practice/4-40/
├── .env.example        the settings, without your password
├── db/
│   └── create.sql      from practice/3-10/
├── src/
│   ├── database.js     from practice/3-30/
│   ├── film.js         from practice/3-30/
│   ├── api.js          the router, from practice/4-10/
│   └── commands/       the commands of the terminal program, from practice/3-35/
├── cli.js              the terminal program, from practice/3-35/
├── commands.txt        from practice/3-35/
└── app.js              the server, from practice/4-10/
```

Put it next to the tree of `assignment/a1/` in Assignment 1: it is the same, with films instead of products.

## Background: what goes where

The files in the root of the project are the ones you run: `cli.js` and `app.js`. They are short, and they only put
the parts together. The parts are in `src/`:

- `database.js` creates the pool, once, from the settings in `.env`.
- `film.js` is the model: every SQL query is there, and nothing else writes SQL.
- `api.js` (the routes) and `commands/` (the commands) call the model, and answer: with JSON or with text.

The terminal program and the server are two ways into the same model. Change a query in `film.js`, and both see it.

## 1. Copy the files

From the root of your repo:

```bash
mkdir -p practice/4-40/db practice/4-40/src
cp practice/3-10/create.sql practice/4-40/db/
cp practice/3-30/database.js practice/3-30/film.js practice/4-40/src/
cp practice/4-10/api.js practice/4-40/src/
cp -r practice/3-35/commands practice/4-40/src/
cp practice/3-35/cli.js practice/3-35/commands.txt practice/4-10/app.js practice/4-40/
```

`main.js` and `injection.js` from 3-30 were for trying things out; they are not part of the project.

## 2. The imports

An import is relative to the file it is in, so the paths that went to another directory are now wrong. Change them:

| File | Before | After |
|---|---|---|
| `src/api.js` | `'../3-30/film.js'` | `'./film.js'` |
| `src/commands/film.js` | `'../../3-30/film.js'` | `'../film.js'` |
| `src/commands/director.js` | `'../../3-30/film.js'` | `'../film.js'` |
| `cli.js` | `'./commands/film.js'`, `'./commands/director.js'` | `'./src/commands/film.js'`, `'./src/commands/director.js'` |
| `app.js` | `'./api.js'` | `'./src/api.js'` |

`src/film.js` imports `'./database.js'`, which is still next to it.

## 3. The settings and the scripts

The project gets its own `.env`. Copy the one from 3-30, and add the port of the server as a first line,
`PORT=3000`. The rest stays as you had it in 3-30:

```bash
cp practice/3-30/.env practice/4-40/.env
```

```
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=student
DB_PASSWORD=your-password
DB_DATABASE=film
```

That is your `.env`, with your own password. Create `practice/4-40/.env.example` with the same lines, and
`your-password` instead of the password: it is the one you commit. `.env` is not committed, since `.gitignore` says
so.

Add two scripts to `scripts` in the `package.json` in the root of your repo:

```json
"film": "node --env-file=practice/4-40/.env practice/4-40/app.js",
"film:cli": "node --env-file=practice/4-40/.env practice/4-40/cli.js"
```

## 4. Run it

Load the data again, and run the terminal program with the commands from the file:

```bash
mariadb -u student -p film < practice/4-40/db/create.sql
npm run film:cli --silent < practice/4-40/commands.txt
```

### 4.1 The terminal program

```text
> film list
5  1957  8.1  The Seventh Seal (Ingmar Bergman)
6  1957  8.1  Wild Strawberries (Ingmar Bergman)
2  1988  8.1  My Neighbor Totoro (Hayao Miyazaki)
1  2001  8.6  Spirited Away (Hayao Miyazaki)
3  2017  7.4  Lady Bird (Greta Gerwig)
4  2019  7.8  Little Women (Greta Gerwig)

> film show 1
1  Spirited Away, 2001, rating 8.6, director 1

> film show 42
Film 42 not found

> director list
2  Greta Gerwig, USA
1  Hayao Miyazaki, Japan
3  Ingmar Bergman, Sweden

> film search aw
1  Spirited Away
6  Wild Strawberries

4 ok, 0 warn, 1 failed
```

The same as in 3-35. Then start the server with `npm run film`, and ask it for a film in another terminal:

```bash
curl http://localhost:3000/api/films/1
```

### 4.2 The server

```text
{"id":1,"title":"Spirited Away","year":2001,"rating":8.6,"director_id":1}
```

Try `/api/films`, `/api/directors` and `/api/films/42` too: they answer as in 4-10. Stop the server with `Ctrl+C`.

## 5. From films to products

Assignment 1 is this project once more, in `assignment/a1/`, with the tables `product` and `supplier` instead of
`film` and `director`. Its scripts are `a1` and `a1:cli`, and it adds a `README.md` and your `report.md`. The
requirements say which commands and routes it has.

## Check and commit

```bash
npm run check
git add package.json practice/4-40
git status
git commit -m "4-40 The film project"
```

`git status` must not show `practice/4-40/.env` as added. If you have a remote of your own, push with `git push`.

### Verify

- [ ] `npm run film:cli` and `npm run film` run the terminal program and the server, from `practice/4-40/`.
- [ ] No import goes outside `practice/4-40/`.
- [ ] `.env.example` is committed, and `.env` is not.
- [ ] You can say what each file in the project does, and which of them write SQL.

<details>
<summary><code>Cannot find module '.../practice/4-40/...'</code></summary>

An import still has its old path. The message says which file it looked for; look for that path in the imports, and
count the levels from the file the import is in. See the table in step 2.

</details>

<details>
<summary><code>node: practice/4-40/.env: not found</code></summary>

The project has no `.env` yet. Copy the one from 3-30 as in step 3.

</details>

<details>
<summary>Every route answers 500, or the terminal program says <code>Access denied</code></summary>

The settings in `practice/4-40/.env` are wrong. See "The database" in
[Troubleshooting](../doc/troubleshooting.md#the-database).

</details>

## Read more

- [Assignment 1, "Where and how"](assignment-1.md#where-and-how): the same tree, for products. Read it again now.
