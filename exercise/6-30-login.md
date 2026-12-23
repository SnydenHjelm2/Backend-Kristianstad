# 6-30 Log in to the film API: a login route and a middleware (optional, for VG)

*Optional, for VG.* Assignment 2 asks for this for VG: a login that gives a token, and routes that need it.

Anyone can read the films, but only a logged in user may change them. In this exercise the film API gets a table of
users, `POST /api/login` that gives a JWT, and a middleware that lets a request through to the routes that write only
with a valid token.

You need 5-30, 6-10 and 6-20 done. When you are done, these files are new or changed:

```
practice/5-20/
├── .env, .env.example   JWT_SECRET
├── db/create.sql        the table user
├── src/
│   ├── auth.js          login() and the middleware requireLogin, new
│   └── api.js           POST /login, and the middleware on the routes that write
└── curl.sh              logs in first, and sends the token
```

## Background: the login flow

1. The client sends `POST /api/login` with a username and a password.
2. The server looks the user up, and checks the password against the hash with `bcrypt.compare()`.
3. If it matches, the server signs a JWT with the user's id and name, and answers `{ "token": "..." }`. If not, 401.
4. The client sends the token in a header with each request that needs it: `Authorization: Bearer <token>`.
5. A middleware on those routes verifies the token. If it is good, it puts the user in `req.user` and calls `next()`;
   if it is missing, wrong or expired, it answers 401 and the route never runs.

401 *Unauthorized* means "log in first". A wrong username gives the same answer as a wrong password, so the answer
does not tell which usernames exist.

## 1. Users in the database

1. Make a hash for each of two users with the program from 6-10:

   ```bash
   node practice/6-10/hash.js anna-password
   node practice/6-10/hash.js ben-password
   ```

2. At the top of `practice/5-20/db/create.sql`, add a drop of the table `user` after the two you have. The drops
   come first, so that the file can be loaded again and again:

   ```sql
   DROP TABLE IF EXISTS film;
   DROP TABLE IF EXISTS director;
   DROP TABLE IF EXISTS user;
   ```

3. Last in the file, create the table and add the two users:

   ```sql
   -- The users of the API. The passwords are bcrypt hashes of anna-password and ben-password.
   CREATE TABLE user (
     id INT AUTO_INCREMENT PRIMARY KEY,
     username VARCHAR(40) NOT NULL UNIQUE,
     password VARCHAR(60) NOT NULL
   );

   INSERT INTO user (username, password) VALUES
     ('anna', '$2b$10$utCiqD6lcZRfqNWr3rWxc.a4XRjONcgR7Jwl8qzm399QXq4mvMKli'),
     ('ben', '$2b$10$BWx9GtdFeh.NfFb0YREDw.C6VBrJxII0nV4.q2s/kEPp0Eo7j20km');
   ```

   Paste the two hashes you made in 1 in place of these, or keep these: they are right too. A bcrypt hash is 60
   characters, hence `VARCHAR(60)`.

4. Load the file again:

   ```bash
   mariadb -u student -p film < practice/5-20/db/create.sql
   ```

## 2. The secret in .env

The server signs and verifies the tokens with a secret, which is a setting like the password of the database.

1. Add the secret last in `practice/5-20/.env`, a long random text of your own:

   ```
   JWT_SECRET=a-long-random-secret
   ```

2. Add the same line last in `practice/5-20/.env.example`, with the placeholder as it is here. `.env.example` is
   committed and tells what settings the program needs; `.env` holds the real values and is never committed.

3. Restart the server if it is running: `.env` is read only when it starts.

## 3. login()

`login()` does steps 2 and 3 of the flow: it looks the user up, compares the password with the hash, and signs a
token. It gives `undefined` both for a user that does not exist and for a wrong password, so the route cannot tell
the two apart either.

1. Create `practice/5-20/src/auth.js`, with the imports. `bcrypt` and `jsonwebtoken` you installed in 6-10 and 6-20,
   and `pool` is the one `film.js` uses:

   ```js
   import bcrypt from 'bcrypt'
   import jwt from 'jsonwebtoken'
   import pool from './database.js'
   ```

2. Start from this frame in `practice/5-20/src/auth.js`:

   ```js
   /**
    * Check a username and a password, and give a token that expires in an hour; undefined when either is wrong.
    * @param {string} username
    * @param {string} password
    * @returns {Promise<string|undefined>}
    */
   export async function login(username, password) {
     // Select the user with the username, with a placeholder ? in the SQL, and take the first row
     // No user, or bcrypt.compare() of the password and the hash is false: return undefined
     // Sign a token with the id and the username, never the password, with process.env.JWT_SECRET
     // Let it expire in an hour: { expiresIn: '1h' }
   }
   ```

<details>
<summary>A solution: <code>login()</code> in <code>practice/5-20/src/auth.js</code></summary>

```js
export async function login(username, password) {
  const [rows] = await pool.query('SELECT * FROM user WHERE username = ?', [username])
  const user = rows[0]
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return undefined
  }
  return jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  })
}
```

</details>

## 4. requireLogin()

`requireLogin()` is a middleware, step 5 of the flow. A middleware has a third parameter, `next`: calling it lets
the request go on to the route, and answering instead stops it there. The client sends the token in the header
`Authorization: Bearer <token>`, and `req.get('Authorization')` gives the header, or `undefined` when there is none.

Start from this frame in `practice/5-20/src/auth.js`, below `login()`:

```js
/**
 * Middleware: let the request through only with a valid token in Authorization: Bearer <token>, and put the user
 * from the token in req.user. Otherwise 401.
 */
export function requireLogin(req, res, next) {
  // Split the header in two at the space: the scheme 'Bearer' and the token; use '' when there is no header
  // No Bearer, or no token: answer 401 with an error
  // jwt.verify() the token with process.env.JWT_SECRET, and put the payload in req.user
  // verify() throws when the token is wrong or has expired: catch it and answer 401
  // All is well: call next()
}
```

<details>
<summary>A solution: <code>requireLogin()</code> in <code>practice/5-20/src/auth.js</code></summary>

```js
export function requireLogin(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Log in first: Authorization: Bearer <token>' })
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'The token is wrong or has expired' })
  }
  next()
}
```

</details>

## 5. The routes

1. At the top of `practice/5-20/src/api.js`, import the two functions:

   ```js
   import { login, requireLogin } from './auth.js'
   ```

2. Add the login route in `api.js`, after `toId()` and before the routes of the films:

   ```js
   router.post('/login', async (req, res) => {
     const token = await login(req.body?.username, req.body?.password)
     if (!token) {
       return res.status(401).json({ error: 'Wrong username or password' })
     }
     res.json({ token })
   })
   ```

   `req.body?.username` is `undefined` when there is no body at all, instead of an error.

A middleware can be put on one route, between the path and the handler. Express runs the functions of a route in
order, so `requireLogin` must come before the handler: it stops a request without a good token before the handler
has changed anything in the database. Put it on each route that writes. The routes that read stay open.

3. `POST /films`:

   ```js
   router.post('/films', requireLogin, async (req, res) => { // new
   ```

4. `PUT /films/:id`:

   ```js
   router.put('/films/:id', requireLogin, async (req, res) => { // new
   ```

5. `PATCH /films/:id`, if you did 5-40:

   ```js
   router.patch('/films/:id', requireLogin, async (req, res) => { // new
   ```

6. `DELETE /films/:id`:

   ```js
   router.delete('/films/:id', requireLogin, async (req, res) => { // new
   ```

Only the first line of each route changes; the rest of it stays as it is.

## 6. Try it

Start the server again, or restart it if it is running, in a terminal of its own:

```bash
npm run film-api
```

Send the requests from another terminal, one at a time, with `PORT` set there:

```bash
export PORT=3000
```

#### Log in as anna

```bash
curl -s -X POST -H 'Content-Type: application/json' -d '{"username":"anna","password":"anna-password"}' \
  localhost:$PORT/api/login
```

The answer is a token, shortened here:

```
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhbm5hIiwiaWF0Ijo..."}
```

#### A wrong password

```bash
curl -s -X POST -H 'Content-Type: application/json' -d '{"username":"anna","password":"wrong"}' \
  localhost:$PORT/api/login
```

```text
{"error":"Wrong username or password"}
```

#### DELETE without a token

```bash
curl -s -X DELETE localhost:$PORT/api/films/6
```

```text
{"error":"Log in first: Authorization: Bearer <token>"}
```

#### DELETE with a wrong token

```bash
curl -s -X DELETE -H 'Authorization: Bearer abc' localhost:$PORT/api/films/6
```

```text
{"error":"The token is wrong or has expired"}
```

#### DELETE with the token

Log in again, and keep the token in a shell variable. `sed` picks it out of the answer, and works in Git Bash too:

```bash
TOKEN=$(curl -s -X POST -H 'Content-Type: application/json' -d '{"username":"anna","password":"anna-password"}' \
  localhost:$PORT/api/login | sed -E 's/.*"token":"([^"]+)".*/\1/')
echo "$TOKEN"
```

Send it in the header:

```bash
curl -s -X DELETE -H "Authorization: Bearer $TOKEN" localhost:$PORT/api/films/6
```

```text
{"message":"Film 6 deleted"}
```

The film is gone now; load `create.sql` again to get it back.

## 7. The token in curl.sh

Copying the token by hand works once. In `practice/5-20/curl.sh`, log in first in the same way.

1. Right after the line with `url=`, log in and keep the header in a variable:

   ```bash
   echo '--- POST /login'
   TOKEN=$(curl -s -X POST -H 'Content-Type: application/json' \
     -d '{"username":"anna","password":"anna-password"}' "$url/login" | sed -E 's/.*"token":"([^"]+)".*/\1/')
   echo "$TOKEN"
   auth="Authorization: Bearer $TOKEN"
   ```

2. Add `-H "$auth"` to every request that writes: the POST, the PUT, the DELETE and the PATCH, for example:

   ```bash
   curl -s -X DELETE -H "$auth" "$url/films/7"
   ```

   Also the two that send a wrong input, the DELETE of `abc` and the POST without a title. Without the token they
   stop at the login with 401, and never get to show their 400.

3. Last in the file, add a request without the token, which gives 401:

   ```bash
   echo '--- DELETE /films/1 without a token: 401'
   curl -s -i -X DELETE "$url/films/1"
   echo
   ```

4. Load the data again, and run the file, with the server running:

   ```bash
   mariadb -u student -p film < practice/5-20/db/create.sql
   bash practice/5-20/curl.sh
   ```

## Check and commit

`curl.sh` changed the data, and the tests of 4-50 expect the data of `create.sql`, so load it again first:

```bash
mariadb -u student -p film < practice/5-20/db/create.sql
npm run check
git add practice/5-20
git status
git commit -m "6-30 Log in to the film API"
```

`git status` must not show `.env` as added: it has your secret now too. If you have a remote of your own, push with
`git push`.

### Verify

- [ ] `POST /api/login` gives a token for `anna` and `anna-password`, and 401 for a wrong password or username.
- [ ] The routes that write answer 401 without a token, or with a wrong one, and work with a good one.
- [ ] `curl.sh` logs in first, and sends the token.
- [ ] You can tell the login flow, step by step, and say where in your code each step is.

<details>
<summary>Every login gives 500: <code>secretOrPrivateKey must have a value</code></summary>

`JWT_SECRET` is missing from `practice/5-20/.env`, or the server was started before you added it. Add it and restart.

</details>

## Read more

- Writing middleware for Express: https://expressjs.com/en/guide/writing-middleware.html
- 401 Unauthorized, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401
