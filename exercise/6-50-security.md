# 6-50 Security: a recap, and Helmet (optional)

*Optional.* The course has met several attacks on a web application on the way, each in its own exercise. This
exercise puts them side by side, as a recap for the written exam, and adds one thing to the film API: Helmet.

You need 5-20 done. When you are done, this file is changed:

```
practice/5-20/
└── app.js   uses helmet()
```

## 1. What you have done already

Go through the table, and open the exercise of each row you do not remember. For each, say in a sentence what the
attack is and what stops it.

| Attack | What happens | What stops it | Where |
|---|---|---|---|
| XSS, cross-site scripting | text from a user is shown as HTML, and a `<script>` in it runs in another user's browser | escape the output: `<%= %>` in EJS, never `<%- %>` with user data | 2-30, 4-30 |
| SQL injection | a value from the user becomes part of the SQL, and changes what the query does | placeholders, `?`, never a value pasted into the SQL string | 3-30, 4-20 |
| Stolen passwords | a copy of the database shows every password | bcrypt hashes, with salt and cost | 6-10 |
| A forged login | someone claims to be another user | a signed token that expires, checked by a middleware | 6-20, 6-30 |
| Someone else's data | a logged in user asks for another user's rows | the user from the token in every `WHERE` | 6-40 |
| Secrets in the repo | a password or a JWT secret is pushed for anyone to read | `.env` in `.gitignore`, `.env.example` with placeholders | 3-30 |
| A leaking error | a stack trace shows the code and the database to the client | an error handler that answers 500 with a short message, and logs the rest | 4-10 |

The common thread: never trust what comes from the client. The URL, the query string, the body and the headers can
all be set to anything.

## 2. Helmet

The answers of a server have headers, and some of them tell the browser to be careful: not to run scripts from other
sites, not to be shown inside a frame on another site, and so on. Express sets none of them. *Helmet* is a middleware
that sets a sensible group of them.

### 2.1 The headers before

Start the server, or restart it if it is running, in a terminal of its own:

```bash
npm run film-api
```

In another terminal, set `PORT`:

```bash
export PORT=3000
```

Use the port the server says it listens on, the `PORT` in `practice/5-20/.env`.

#### The headers without Helmet

`-i` shows the headers of the answer before its body:

```bash
curl -s -i localhost:$PORT/api/films/1
```

```text
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
```

After them come `Content-Length`, `ETag`, `Date` and a few more, and then the film. `X-Powered-By: Express` tells
anyone what the server runs, which helps an attacker more than it helps anyone else.

### 2.2 Add Helmet

1. Install it:

   ```bash
   npm install helmet
   ```

2. At the top of `practice/5-20/app.js`, import it:

   ```js
   import helmet from 'helmet'
   ```

3. Use it first of all the middleware, before `express.json()`. Express runs the middleware in the order of the
   `app.use()` lines, so with Helmet first every answer gets its headers, also the error answer for a body that is
   not JSON, which `express.json()` refuses before any route runs:

   ```js
   const app = express()
   const port = process.env.PORT ?? 3000

   // Headers that make the answers safer in a browser
   app.use(helmet()) // new

   // Read a JSON body into req.body
   app.use(express.json())
   ```

### 2.3 The headers after

Restart the server, and send the same request again.

#### The headers with Helmet

```bash
curl -s -i localhost:$PORT/api/films/1
```

`X-Powered-By` is gone, and there are about a dozen new headers. The first is a long `Content-Security-Policy`,
which says where the page may load scripts, styles and images from, and after it come:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Origin-Agent-Cluster: ?1
Referrer-Policy: no-referrer
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: SAMEORIGIN
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
```

`X-Frame-Options: SAMEORIGIN` says that only pages of the same site may show the answer in a frame, and
`X-Content-Type-Options: nosniff` that the browser must trust the `Content-Type` and not guess.

## 3. Two more words for the exam

- **CORS**, cross-origin resource sharing. A browser lets a page call an API on *another* site only if the API says
  so, with a header like `Access-Control-Allow-Origin`. It protects the user in the browser; `curl` does not care.
  The API in this course is called from `curl` and from pages on the same server, so it needs no CORS.
- **CSRF**, cross-site request forgery. Another site makes the user's browser send a request to your site, with the
  user's cookie attached. An API that takes its login from an `Authorization` header, as in 6-30, and not from a
  cookie, is not open to it: the other site cannot set that header.

## Check and commit

```bash
npm run check
git add package.json package-lock.json practice/5-20/app.js
git commit -m "6-50 Security"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] You can explain each row of the table in step 1: the attack, and what stops it.
- [ ] The film API answers with the headers of Helmet.
- [ ] You can say what CORS and CSRF are, in a sentence each.

## Read more

- OWASP Top 10, the most common risks of a web application: https://owasp.org/Top10/
- Helmet: https://helmetjs.github.io/
- Express security best practices: https://expressjs.com/en/advanced/best-practice-security.html
