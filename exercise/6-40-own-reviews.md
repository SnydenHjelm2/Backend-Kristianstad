# 6-40 Reviews of your own: rows that belong to a user (optional, for VG)

*Optional, for VG.* In Assignment 2, each agent reaches only their own missions; this exercise shows how, with
reviews of the films.

A login says *who* the user is. Many APIs also need to say *what* the user may reach. In this exercise each user
writes reviews of films, and sees and deletes only their own: someone else's review answers 404, as if it were not
there.

You need 6-30 done. When you are done, these files are new or changed:

```
practice/5-20/
├── db/create.sql    the table review
├── src/
│   ├── review.js    the SQL of the reviews, new
│   └── reviews.js   a router for /api/reviews, behind the login, new
├── app.js           uses the new router
└── curl.sh          requests for the reviews
```

## Background: the user comes from the token

Every query of the reviews has the user's id in its `WHERE`:

```sql
SELECT * FROM review WHERE id = ? AND user_id = ?
```

A review that is someone else's is then not found, and the answer is 404. 404, not 403 *Forbidden*: 403 would tell
that the review exists. The API does not reveal that.

The id of the user comes from the token, `req.user.id`, which `requireLogin` put there. Never from the body or the
URL: those the client can set to anything, the token it cannot change.

## 1. The table

1. At the top of `practice/5-20/db/create.sql`, drop the table `review` first. It points to both `film` and `user`,
   and the database refuses to drop a table that another table points to. The drops are now:

   ```sql
   DROP TABLE IF EXISTS review;
   DROP TABLE IF EXISTS film;
   DROP TABLE IF EXISTS director;
   DROP TABLE IF EXISTS user;
   ```

2. Last in the file, create the table and add four reviews:

   ```sql
   -- Each review belongs to a user, who alone can see it.
   CREATE TABLE review (
     id INT AUTO_INCREMENT PRIMARY KEY,
     film_id INT NOT NULL,
     user_id INT NOT NULL,
     stars INT NOT NULL,
     text VARCHAR(200) NOT NULL DEFAULT '',
     FOREIGN KEY (film_id) REFERENCES film (id),
     FOREIGN KEY (user_id) REFERENCES user (id)
   );

   INSERT INTO review (film_id, user_id, stars, text) VALUES
     (1, 1, 5, 'The bathhouse!'),
     (5, 1, 4, 'Chess with Death'),
     (3, 2, 4, 'Sacramento'),
     (2, 2, 5, 'The cat bus');
   ```

   Anna (1) has reviews 1 and 2, Ben (2) has 3 and 4.

3. Load the file again:

   ```bash
   mariadb -u student -p film < practice/5-20/db/create.sql
   ```

## 2. The model

The SQL of the reviews goes in a file of its own, `practice/5-20/src/review.js`, as the SQL of the films is in
`film.js`. Each function takes the id of the user, and has it in its `WHERE`.

1. Create `practice/5-20/src/review.js` with the two functions that read. They are given:

   ```js
   import pool from './database.js'

   /**
    * The reviews of one user.
    * @param {number} userId
    * @returns {Promise<object[]>}
    */
   export async function getReviewsOf(userId) {
     const [rows] = await pool.query('SELECT * FROM review WHERE user_id = ? ORDER BY id', [userId])
     return rows
   }

   /**
    * One review of the user, or undefined when there is none with that id, or it is someone else's.
    * @param {number} id
    * @param {number} userId
    * @returns {Promise<object|undefined>}
    */
   export async function getReviewOf(id, userId) {
     const [rows] = await pool.query('SELECT * FROM review WHERE id = ? AND user_id = ?', [id, userId])
     return rows[0]
   }
   ```

### 2.1 addReview()

`addReview()` saves a new review by the user, and gives its id, as `addFilm()` does in `film.js`. The user is a
parameter of its own, so a `user_id` in the review from the body is never used.

Start from this frame in `practice/5-20/src/review.js`:

```js
/**
 * Add a review by the user, and give its new id.
 * @param {number} userId
 * @param {object} review with film_id, stars and text
 * @returns {Promise<number>}
 */
export async function addReview(userId, { film_id, stars, text = '' }) {
  // INSERT the film_id, the userId, the stars and the text, with a placeholder ? for each
  // Return the insertId of the result
}
```

`text = ''` in the parameter gives `text` the value `''` when the review has none.

<details>
<summary>A solution: <code>addReview()</code> in <code>practice/5-20/src/review.js</code></summary>

```js
export async function addReview(userId, { film_id, stars, text = '' }) {
  const [result] = await pool.query(
    'INSERT INTO review (film_id, user_id, stars, text) VALUES (?, ?, ?, ?)',
    [film_id, userId, stars, text]
  )
  return result.insertId
}
```

</details>

### 2.2 deleteReviewOf()

`deleteReviewOf()` deletes a review only when it is the user's, and gives the number of rows deleted, as
`deleteFilm()` does. 0 means that the review is not there, or that it is someone else's: the route answers 404 for
both.

Start from this frame in `practice/5-20/src/review.js`:

```js
/**
 * Delete a review of the user, and give the number of rows deleted: 0 when it is not there, or someone else's.
 * @param {number} id
 * @param {number} userId
 * @returns {Promise<number>}
 */
export async function deleteReviewOf(id, userId) {
  // DELETE the review WHERE both the id and the user_id match
  // Return the affectedRows of the result
}
```

<details>
<summary>A solution: <code>deleteReviewOf()</code> in <code>practice/5-20/src/review.js</code></summary>

```js
export async function deleteReviewOf(id, userId) {
  const [result] = await pool.query('DELETE FROM review WHERE id = ? AND user_id = ?', [id, userId])
  return result.affectedRows
}
```

</details>

## 3. A router behind the login

Every route of the reviews needs a login, so the middleware goes on the whole router, with `router.use()`, instead of
on each route. In each route, the user is `req.user.id`, which `requireLogin` took from the token.

1. Create `practice/5-20/src/reviews.js`, with the first route. `requireLogin` is from `auth.js` in 6-30, `getFilm`
   from `film.js`, and `toId()` is a copy of the one in `api.js`:

   ```js
   import express from 'express'
   import { requireLogin } from './auth.js'
   import { getFilm } from './film.js'
   import { getReviewsOf, getReviewOf, addReview, deleteReviewOf } from './review.js'

   const router = express.Router()

   // Every route of the reviews needs a login, and works on the reviews of the user in the token
   router.use(requireLogin)

   /** A whole number from the URL, or undefined when it is not one. */
   function toId(value) {
     return /^\d+$/.test(value) ? Number(value) : undefined
   }

   router.get('/', async (req, res) => {
     res.json(await getReviewsOf(req.user.id))
   })

   export default router
   ```

2. In `practice/5-20/app.js`, import the router next to the import of `api`:

   ```js
   import api from './src/api.js'
   import reviews from './src/reviews.js' // new
   ```

3. Mount it right after the first router, and before the handler that answers 404 for every other path. A request
   that gets to that handler never reaches a router mounted after it:

   ```js
   app.use('/api', api)
   app.use('/api/reviews', reviews) // new
   ```

The paths in `reviews.js` are relative to `/api/reviews`: `'/'` is `/api/reviews`, `'/:id'` is `/api/reviews/3`.
Add the three other routes to `reviews.js`, before `export default router`.

### 3.1 GET /api/reviews/:id, one review

The route answers with one review of the user, for example `GET /api/reviews/3`. Someone else's review is not found,
just as one that is not there.

Start from this frame in `practice/5-20/src/reviews.js`, after the route `'/'`:

```js
router.get('/:id', async (req, res) => {
  // The id from the URL with toId(): 400 when it is not a whole number
  // getReviewOf() the id and req.user.id: 404 when it finds nothing
  // Otherwise answer with the review
})
```

<details>
<summary>A solution: <code>GET /:id</code> in <code>practice/5-20/src/reviews.js</code></summary>

```js
router.get('/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const review = await getReviewOf(id, req.user.id)
  if (!review) {
    return res.status(404).json({ error: `Review ${id} not found` })
  }
  res.json(review)
})
```

</details>

### 3.2 POST /api/reviews, a new review

The route adds a review of a film, with a body such as `{ "film_id": 1, "stars": 4 }`. The user of the new review is
`req.user.id`, whatever the body says: a `user_id` in the body is not passed on.

Start from this frame in `practice/5-20/src/reviews.js`, after the route `'/:id'`:

```js
router.post('/', async (req, res) => {
  // Take film_id and stars from req.body, or from {} when there is no body
  // 400 when stars is not a whole number from 1 to 5
  // 400 when film_id is not a whole number, or getFilm() does not find the film
  // addReview() with req.user.id and the body, then answer 201 and the new review from getReviewOf()
})
```

<details>
<summary>A solution: <code>POST /</code> in <code>practice/5-20/src/reviews.js</code></summary>

```js
router.post('/', async (req, res) => {
  const { film_id, stars } = req.body ?? {}
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ error: 'stars must be a whole number from 1 to 5' })
  }
  if (!Number.isInteger(film_id) || !(await getFilm(film_id))) {
    return res.status(400).json({ error: `Film ${film_id} not found` })
  }
  const id = await addReview(req.user.id, req.body)
  res.status(201).json(await getReviewOf(id, req.user.id))
})
```

</details>

### 3.3 DELETE /api/reviews/:id, delete a review

The route deletes one review of the user, for example `DELETE /api/reviews/3`. Someone else's review is not deleted:
it gives 404, just as one that is not there.

Start from this frame in `practice/5-20/src/reviews.js`, after the route `POST '/'`, before `export default router`:

```js
router.delete('/:id', async (req, res) => {
  // The id from the URL with toId(): 400 when it is not a whole number
  // deleteReviewOf() the id and req.user.id: 404 when it deleted nothing
  // Otherwise answer { message: 'Review 5 deleted' }, with the id
})
```

<details>
<summary>A solution: <code>DELETE /:id</code> in <code>practice/5-20/src/reviews.js</code></summary>

```js
router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id)
  if (id === undefined) {
    return res.status(400).json({ error: 'The id must be a whole number' })
  }
  const deleted = await deleteReviewOf(id, req.user.id)
  if (deleted === 0) {
    return res.status(404).json({ error: `Review ${id} not found` })
  }
  res.json({ message: `Review ${id} deleted` })
})
```

</details>

## 4. Try it as two users

Start the server again, or restart it if it is running, in a terminal of its own:

```bash
npm run film-api
```

Send the requests from another terminal, one at a time, with `PORT` set there:

```bash
export PORT=3000
```

Use the port the server says it listens on, the `PORT` in `practice/5-20/.env`.

#### Log in as Anna and Ben

Keep the token of each in a shell variable of its own, picked out with `sed` as in `curl.sh`:

```bash
ANNA=$(curl -s -X POST -H 'Content-Type: application/json' -d '{"username":"anna","password":"anna-password"}' \
  localhost:$PORT/api/login | sed -E 's/.*"token":"([^"]+)".*/\1/')
BEN=$(curl -s -X POST -H 'Content-Type: application/json' -d '{"username":"ben","password":"ben-password"}' \
  localhost:$PORT/api/login | sed -E 's/.*"token":"([^"]+)".*/\1/')
echo "$ANNA"
echo "$BEN"
```

#### The reviews of Anna

```bash
curl -s -H "Authorization: Bearer $ANNA" localhost:$PORT/api/reviews
```

Only her two, on one line, wrapped here:

```
[{"id":1,"film_id":1,"user_id":1,"stars":5,"text":"The bathhouse!"},
{"id":2,"film_id":5,"user_id":1,"stars":4,"text":"Chess with Death"}]
```

#### Someone else's review

Review 3 is Ben's. Ask for it with the token of Anna:

```bash
curl -s -H "Authorization: Bearer $ANNA" localhost:$PORT/api/reviews/3
```

```text
{"error":"Review 3 not found"}
```

#### Review 3 as Ben

```bash
curl -s -H "Authorization: Bearer $BEN" localhost:$PORT/api/reviews/3
```

```text
{"id":3,"film_id":3,"user_id":2,"stars":4,"text":"Sacramento"}
```

#### A new review that claims to be Ben's

Anna sends `"user_id":2` in the body:

```bash
curl -s -X POST -H "Authorization: Bearer $ANNA" -H 'Content-Type: application/json' \
  -d '{"film_id":6,"stars":4,"user_id":2}' localhost:$PORT/api/reviews
```

The review is Anna's anyway, `"user_id":1`, since the user comes from the token:

```text
{"id":5,"film_id":6,"user_id":1,"stars":4,"text":""}
```

#### Too many stars

```bash
curl -s -X POST -H "Authorization: Bearer $ANNA" -H 'Content-Type: application/json' \
  -d '{"film_id":6,"stars":9}' localhost:$PORT/api/reviews
```

```text
{"error":"stars must be a whole number from 1 to 5"}
```

#### Delete the review of Ben as Anna

```bash
curl -s -X DELETE -H "Authorization: Bearer $ANNA" localhost:$PORT/api/reviews/3
```

```text
{"error":"Review 3 not found"}
```

With `$BEN` instead, the answer is `{"message":"Review 3 deleted"}`.

#### The reviews without a token

```bash
curl -s localhost:$PORT/api/reviews
```

```text
{"error":"Log in first: Authorization: Bearer <token>"}
```

## 5. The reviews in curl.sh

Add requests for the reviews to `practice/5-20/curl.sh`. They use `$auth`, the header with the token of Anna from
6-30.

1. Last in the file, the reviews of Anna:

   ```bash
   echo '--- GET /reviews: only the reviews of anna'
   curl -s -H "$auth" "$url/reviews"
   echo
   ```

2. A new review:

   ```bash
   echo '--- POST /reviews'
   curl -s -X POST -H "$auth" -H 'Content-Type: application/json' -d '{"film_id":6,"stars":4}' "$url/reviews"
   echo
   ```

3. A review of Ben, which gives 404:

   ```bash
   echo '--- GET /reviews/3, a review of ben: 404'
   curl -s -i -H "$auth" "$url/reviews/3"
   echo
   ```

4. Load the data again, and run the file, with the server running:

   ```bash
   mariadb -u student -p film < practice/5-20/db/create.sql
   bash practice/5-20/curl.sh
   ```

## Check and commit

The requests changed the data, and the tests of 4-50 expect the data of `create.sql`, so load it again first:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run check
git add practice/5-20
git commit -m "6-40 Reviews of your own"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `GET /api/reviews` gives only the reviews of the user in the token.
- [ ] Someone else's review answers 404, for `GET` and `DELETE`.
- [ ] A new review belongs to the user in the token, whatever the body says.
- [ ] Without a token every route of the reviews answers 401.
- [ ] You can say why the user comes from the token and not from the body.

<details>
<summary>An older <code>create.sql</code> no longer loads: <code>Cannot delete or update a parent row</code></summary>

`practice/3-10/create.sql` and `practice/4-40/db/create.sql` drop the table `film`, but `review` now points to it,
and the database refuses. Load `practice/5-20/db/create.sql` first, or drop the table yourself in the terminal client
with `DROP TABLE review;`.

</details>

## Read more

- `express.Router` and `router.use()`: https://expressjs.com/en/5x/api.html#router
- Broken access control, OWASP Top 10: https://owasp.org/Top10/A01_2021-Broken_Access_Control/
