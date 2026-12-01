# 4-30 Web pages from the database: the films with EJS (optional)

The film server of 4-10 and 4-20 gets web pages next to its JSON: a page with the films and a form for the filters,
and a page for one film. The data comes from the same functions in `film.js`; only the answer changes, from
`res.json()` to `res.render()` with an EJS template, as in 2-30.

This exercise is optional: Assignment 1 is a JSON API and needs no web pages. Do it if you want to see the same data as
a page, or if you plan a front end of your own later.

You need 2-30 (EJS is installed in your repo), 4-10 and 4-20 done, and MariaDB running. When you are done, these files
are new in `practice/4-10/`, next to `app.js` and `api.js`:

```
practice/4-10/
├── page.js            the routes for the web pages
└── views/
    ├── films.ejs      all films, with a form for the filters
    ├── film.ejs       one film
    ├── error.ejs      an error page, for 400 and 404
    └── partials/
        ├── header.ejs the start of every page
        └── footer.ejs the end of every page
```

## Background: the same data, two answers

The JSON routes are for programs: a client reads the JSON and does what it wants with it. A web page is for people:
the server puts the data into HTML, and the browser shows it. Both kinds of route call the same functions, so the SQL
stays in one place, `film.js`:

| Route | Calls | Answers with |
|---|---|---|
| `GET /api/films?director_id=2` | `filterFilms({ directorId: 2 })` | `res.json(films)` |
| `GET /films?director_id=2` | `filterFilms({ directorId: 2 })` | `res.render('films', { films, ... })` |

A form with `method="get"`, which is the default, sends its fields as a query string. A form with the fields
`director_id`, `min_rating` and `search` therefore asks for `/films?director_id=2&min_rating=&search=`: the same
filters as in 4-20. One thing differs: a field that is left empty is still sent, with an empty value. On the page an
empty value means "no filter", while the API of 4-20 answers 400 for `?min_rating=`.

## 1. The templates you are given

Create the header and the footer, as `src/views/partials/` in 2-30 but without the CSS.
`practice/4-10/views/partials/header.ejs`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title><%= title %> | Films</title>
</head>
<body>
<nav><a href="/films">All films</a></nav>
<main>
```

`practice/4-10/views/partials/footer.ejs`:

```html
</main>
</body>
</html>
```

The error page, `practice/4-10/views/error.ejs`, shows a title and a message that the route gives it:

```html
<%- include('partials/header', { title }) %>

<h1><%= title %></h1>

<p><%= message %></p>

<%- include('partials/footer') %>
```

## 2. The server renders pages

Tell Express to use EJS, with the templates in `practice/4-10/views/`, and mount a router for the pages. In
`practice/4-10/app.js`, add the imports at the top:

```js
import path from 'node:path'
```

```js
import page from './page.js'
```

and these lines after `const port = ...`:

```js
app.set('view engine', 'ejs')
app.set('views', path.join(import.meta.dirname, 'views'))
```

Mount the router after the API, and before the 404 handler:

```js
app.use('/api', api)
app.use('/', page)
```

`import.meta.dirname` is `practice/4-10/`, the directory of `app.js`, so the server finds its templates whatever
directory you start it from.

## 3. The list of films

Create `practice/4-10/page.js`:

```js
import express from 'express'
import { filterFilms, getFilm, getDirectors } from '../3-30/film.js'

const router = express.Router()

/** A whole number from the URL, or undefined when it is not one. */
function toId(value) {
  return /^\d+$/.test(value) ? Number(value) : undefined
}

/** An error page with the status 400. */
function badRequest(res, message) {
  res.status(400).render('error', { title: 'Bad request', message })
}

router.get('/', (req, res) => {
  res.redirect('/films')
})

router.get('/films', async (req, res) => {
  // An empty field in the form is sent as an empty value: it means no filter
  const { director_id = '', min_rating = '', search = '' } = req.query
  const filter = {}
  if (director_id !== '') {
    filter.directorId = toId(director_id)
    if (filter.directorId === undefined) {
      return badRequest(res, 'The director must be a whole number')
    }
  }
  if (min_rating !== '') {
    filter.minRating = Number(min_rating)
    if (Number.isNaN(filter.minRating)) {
      return badRequest(res, 'The rating must be a number')
    }
  }
  if (search !== '') {
    filter.search = search
  }
  res.render('films', {
    title: 'Films',
    films: await filterFilms(filter),
    directors: await getDirectors(),
    form: { director_id, min_rating, search },
  })
})

export default router
```

- `director_id = ''` in the destructuring is a default: a filter that is not in the URL at all becomes `''`, the same
  as an empty field.
- The checks are those of 4-20, but a wrong value gives an error *page* with 400, not JSON.
- `res.redirect('/films')` answers `/` with 302 and a `Location`, and the browser goes on to the list.
- `form` gives the values back to the template, so the form shows the filters you chose.

Then the template, `practice/4-10/views/films.ejs`:

```html
<%- include('partials/header', { title }) %>

<h1>Films</h1>

<form action="/films">
  <select name="director_id">
    <option value="">All directors</option>
<% for (const d of directors) { %>
    <option value="<%= d.id %>"<%= String(d.id) === form.director_id ? ' selected' : '' %>><%= d.name %></option>
<% } %>
  </select>
  <input name="min_rating" value="<%= form.min_rating %>" placeholder="Lowest rating">
  <input name="search" value="<%= form.search %>" placeholder="Part of the title">
  <button>Filter</button>
</form>

<% if (form.search !== '') { %>
<p>Films with "<%= form.search %>" in the title:</p>
<% } %>

<ul>
<% for (const film of films) { %>
  <li><a href="/films/<%= film.id %>"><%= film.title %></a>, <%= film.director %>, <%= film.rating %></li>
<% } %>
</ul>

<% if (films.length === 0) { %>
<p>No films match.</p>
<% } %>

<%- include('partials/footer') %>
```

- `<% for (...) { %>` ... `<% } %>` repeats the HTML between them, once for each row; `<% if (...) { %>` shows it only
  when the condition holds.
- `String(d.id)` is needed since `d.id` is a number from the database and `form.director_id` a text from the URL.
  The director that matches gets `selected`, so the menu shows the choice.

Load the data again, start the server (stop the one from 4-20 with `Ctrl+C` first, if it still runs), and ask for
the films of director 2 in another terminal. `grep` keeps only the lines of the list:

```bash
mariadb -u student -pP@ssw0rd film < practice/3-10/create.sql
node --env-file=practice/3-30/.env practice/4-10/app.js
```

```bash
curl -s "http://localhost:3000/films?director_id=2" | grep '<li>'
```

### 3.1 The films of Greta Gerwig

```text
  <li><a href="/films/3">Lady Bird</a>, Greta Gerwig, 7.4</li>
  <li><a href="/films/4">Little Women</a>, Greta Gerwig, 7.8</li>
```

Now open http://localhost:3000/ in the browser. It goes on to `/films`, with all six films. Pick a director, write
`8` as the lowest rating, press *Filter*, and look at the URL in the address bar: the form has made the query string.
Try also `/films?min_rating=high` and `/films?director_id=one`: a page that says *Bad request*, with the status 400
(`curl -i` shows it).

## 4. The page for one film

Write the route `GET /films/:id` yourself, in `page.js` after the one for the list. The template is given,
`practice/4-10/views/film.ejs`:

```html
<%- include('partials/header', { title }) %>

<h1><%= film.title %></h1>

<p>From <%= film.year %>, rating <%= film.rating %>.</p>

<p><a href="/films?director_id=<%= director.id %>">More films by <%= director.name %></a></p>

<%- include('partials/footer') %>
```

The route must:

- get the film with `getFilm(id)`, which has `director_id` but not the name,
- find the director in the array from `getDirectors()`, with `find()`,
- render `film` with `title` (the title of the film), `film` and `director`,
- render `error` with the status 404 and the message `Film 42 not found` when the id is not a whole number, or there is
  no film with it. On a page, `abc` is a film that does not exist as well as `42`; there is no need for a 400 here.

<details>
<summary>A solution</summary>

```js
router.get('/films/:id', async (req, res) => {
  const id = toId(req.params.id)
  const film = id === undefined ? undefined : await getFilm(id)
  if (!film) {
    const message = `Film ${req.params.id} not found`
    return res.status(404).render('error', { title: 'Not found', message })
  }
  const directors = await getDirectors()
  const director = directors.find((d) => d.id === film.director_id)
  res.render('film', { title: film.title, film, director })
})
```

</details>

Restart the server, click on a film in the list, and then try:

```bash
curl -s http://localhost:3000/films/4 | grep -E '<h1>|<p>'
```

### 4.1 Little Women

```text
<h1>Little Women</h1>
<p>From 2019, rating 7.8.</p>
<p><a href="/films?director_id=2">More films by Greta Gerwig</a></p>
```

`/films/42` and `/films/abc` give the error page with 404.

## 5. The search field and XSS

Whatever is written in the search field comes back on the page twice: in the text above the list, and as the `value`
of the field. Write `<script>alert('XSS')</script>` in the field and press *Filter*. The page shows the script as text,
and no dialog: `<%=` escapes it, as in 2-30. Look at what the server sent:

```bash
curl -s --get --data-urlencode "search=<script>alert('XSS')</script>" http://localhost:3000/films | grep 'Films with'
```

### 5.1 The script as text

```text
<p>Films with "&lt;script&gt;alert(&#39;XSS&#39;)&lt;/script&gt;" in the title:</p>
```

The escaping covers the `"` too, which matters in `value="..."`: a `"` in the search that was not escaped would end the
attribute, and the rest of the text could add attributes of its own, such as `onfocus=...`. The rule from 2-30 holds:
data from the user is printed with `<%=`.

The search also goes to the database, through `filterFilms()` and a `?`. The same text is safe twice over: the
placeholder keeps it out of the SQL, and the escaping keeps it out of the HTML.

## Check and commit

Stop the server with `Ctrl+C`, then:

```bash
npm run check
git add practice/4-10
git commit -m "4-30 Web pages from the database with EJS"
```

If `npm run check` says `Code style issues found`, run `npm run format` and look at the change with `git diff`.
If you have a remote of your own, push with `git push`.

### Verify

- [ ] `/films` lists the films from the database, and the form filters them by director, rating and title.
- [ ] `/films/4` shows one film with a link to the other films of its director; `/films/42` gives 404.
- [ ] A wrong filter value gives an error page with 400, and an empty field gives no filter.
- [ ] A script in the search field is shown as text and is not run.
- [ ] `/api/films` answers with JSON as before.

<details>
<summary><code>Error: Failed to lookup view "films" in views directory</code></summary>

Express looks for the template in the directory set with `app.set('views', ...)`. Check that the files are in
`practice/4-10/views/`, and that the line in `app.js` is `path.join(import.meta.dirname, 'views')`.

</details>

<details>
<summary><code>/films</code> answers <code>{"error":"Not found"}</code></summary>

The request never reached the page router, so the 404 handler of 4-10 answered. Check that `app.use('/', page)` is
in `app.js`, before the 404 handler, and that the server has been restarted.

</details>

<details>
<summary>An empty field in the form gives <em>Bad request</em></summary>

The route checks for `undefined`, as the API of 4-20 does, but a form sends an empty field as `''`. Give the values a
default of `''` and check for `!== ''`, as `page.js` above.

</details>

<details>
<summary><code>Cannot read properties of undefined (reading 'name')</code></summary>

`director` is `undefined` in `film.ejs`: the route did not give it, or `find()` found no director. Compare
`d.id === film.director_id`, both numbers, and give `director` to `res.render()`.

</details>

<details>
<summary><code>Error: Cannot find module 'ejs'</code></summary>

EJS is installed in 2-30. Run `npm install ejs` in the root of your repo if you skipped it.

</details>

## Challenge

- The film page runs two queries and searches all directors for one name. Write `getFilmWithDirector(id)` in
  `film.js` with a JOIN, and use it instead.
- An error in a page route gives the JSON of the error handler from 4-10. Make it render an error page with 500 for
  the pages, and keep the JSON for `/api`: `req.originalUrl.startsWith('/api')` tells them apart.

## Read more

- `res.render()` and `res.redirect()` in Express 5: https://expressjs.com/en/5x/api.html#res.render
- EJS, its tags and `include()`: https://ejs.co/#docs
- HTML forms and how they send data: https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Sending_and_retrieving_form_data
- Cross-site scripting (XSS): https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS
