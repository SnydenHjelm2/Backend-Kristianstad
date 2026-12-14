# 5-10 HTTP methods with curl: GET, POST, PUT and DELETE

So far every request was a `GET`: the browser, `fetch()` and `curl` asked for something and got it. A REST API also
takes data *in*: `POST` creates, `PUT` replaces, `DELETE` removes. In this exercise you send those requests with
`curl`, to a small server that answers with what it got, and you keep the requests in a script that you can run again.

When you are done, your repo has:

```
practice/5-10/
├── app.js    the echo server
└── curl.sh   the requests, one after the other
```

## Background: a request with a body

A request has a *method*, a URL, *headers*, and sometimes a *body*. A `GET` has no body; the data it sends is in the
URL. A `POST` or `PUT` sends its data in the body, here as JSON, and says so in a header:

```
POST /echo HTTP/1.1
Content-Type: application/json

{"title":"Lady Bird"}
```

In Express, `express.json()` is a middleware that reads such a body and puts the object in `req.body`. It only does
that when the header says `Content-Type: application/json`; otherwise `req.body` is `undefined`.

The options of `curl` you use:

| Option | What it does |
|---|---|
| `-X POST` | the method; without it `curl` sends a `GET` |
| `-H 'Content-Type: application/json'` | a header |
| `-d '{"title":"Lady Bird"}'` | the body; put JSON in single quotes, so the shell leaves the `"` alone |
| `-i` | show the status line and the headers of the answer too |
| `-s` | silent: no progress bar |

## 1. The echo server

Create `practice/5-10/app.js`. It has two middleware, `express.json()` and a logger, and one route for every method
(`app.all`) that answers with the method, the query string and the body it got:

```js
import express from 'express'

const app = express()
const port = process.env.PORT ?? 3000

// Read a JSON body into req.body, when the request says Content-Type: application/json
app.use(express.json())

// Print each request in the terminal of the server: the method, the path, and the body when there is one
app.use((req, res, next) => {
  console.log(req.method, req.url, req.body ?? '')
  next()
})

// Every method on /echo: answer with what the request held
app.all('/echo', (req, res) => {
  res.json({ method: req.method, query: req.query, body: req.body })
})

app.listen(port, (error) => {
  if (error) {
    throw error
  }
  console.log(`Echo listening on http://localhost:${port}`)
})
```

Start it:

```bash
node practice/5-10/app.js
```

It answers `Echo listening on http://localhost:3000` and waits for requests.

Every request passes the two middleware in the order they are written, before it reaches the route. A middleware
either answers, or calls `next()` to let the request go on:

```mermaid
flowchart LR
  C[curl] --> J["express.json()<br>body to req.body"]
  J -->|"next()"| L["logger<br>console.log(...)"]
  L -->|"next()"| R["app.all('/echo')<br>res.json(...)"]
  R -->|the answer| C
```

The logger comes after `express.json()`, so `req.body` is read when it prints. Keep the terminal of the server in
sight while you send the requests below: each one gets a line there.

## 2. Send requests

Send the requests from another terminal, one at a time. Each one shows a part of a request, in what the server
answers.

### 2.1 GET with a query string

A `GET` sends its data in the URL:

```bash
curl -s "localhost:3000/echo?search=aw"
```

The answer:

```text
{"method":"GET","query":{"search":"aw"}}
```

The server prints `GET /echo?search=aw`. `req.query` has the query string as an object. There is no `body` in the
answer: it was `undefined`, and JSON leaves such a key out.

### 2.2 POST with a body

A `POST` sends its data in the body. `-X` sets the method, `-H` says that the body is JSON, and `-d` is the body:

```bash
curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird"}' localhost:3000/echo
```

The answer:

```text
{"method":"POST","query":{},"body":{"title":"Lady Bird"}}
```

`express.json()` read the body and put the object in `req.body`, and the server prints
`POST /echo { title: 'Lady Bird' }`.

### 2.3 POST without the header

Send the same `POST` without the `-H` part:

```bash
curl -s -X POST -d '{"title":"Lady Bird"}' localhost:3000/echo
```

The answer:

```text
{"method":"POST","query":{}}
```

The body is gone. Without the header, `curl -d` says that the body is a form, and `express.json()` leaves it alone.
The server prints no body either. Forgetting the header is the most common reason for an empty `req.body`.

### 2.4 PUT and DELETE, with the headers

`PUT` and `DELETE` are sent in the same way. Add `-i` to see the status line and the headers of the answer too:

```bash
curl -s -i -X DELETE localhost:3000/echo
```

The answer starts with the status line, then the headers, an empty line, and the body:

```text
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
```

`200 OK` is the status. Try a `PUT` with a body too, as in 2.2 but with `-X PUT`.

## 3. The requests in a script

Typing the requests again and again is slow. Put them in a script, `practice/5-10/curl.sh`:

```bash
#!/usr/bin/env bash
# Requests to the echo server. Start it first, in another terminal: node practice/5-10/app.js
# Run with: bash practice/5-10/curl.sh

url=http://localhost:${PORT:-3000}

echo '--- GET with a query string'
curl -s "$url/echo?search=aw"
echo

echo '--- POST with a JSON body'
curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird"}' "$url/echo"
echo
```

- `${PORT:-3000}` is the port in `PORT`, or 3000 when it is not set.
- `echo` after each `curl` ends the line, since the answer has no newline of its own.

Add a `PUT` and a `DELETE` to the script, and run it:

```bash
bash practice/5-10/curl.sh
```

Stop the server with `Ctrl+C` when you are done. Assignment 2 asks for a script like this one, for its own API.

<details>
<summary>Bruno: the same requests in a window</summary>

[Bruno](https://www.usebruno.com/) is a free program for sending requests, like Postman, that saves each request as
a small text file in a directory of your choice, so a collection can be committed with the code. It shows the status,
the headers and the JSON in a readable way. Use it next to `curl` if you like it; the exercises show `curl`. The article
[Bruno](../doc/bruno.md) shows how to start.

</details>

## Check and commit

```bash
npm run check
git add practice/5-10
git commit -m "5-10 HTTP methods with curl"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] `bash practice/5-10/curl.sh` sends a `GET`, a `POST`, a `PUT` and a `DELETE`, and the server answers each with
  what it got.
- [ ] You can say what `-X`, `-H`, `-d` and `-i` do.
- [ ] You know why `req.body` is `undefined` when the `Content-Type` header is missing.

## Read more

- [HTTP: requests, methods and answers](../doc/http-methods.md): the methods, the headers, the status code
- [curl: HTTP from the terminal](../doc/curl.md): the commands you use most
- [Bruno: an API client](../doc/bruno.md): the same requests in a window, saved in the repo
- HTTP request methods, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods
- `express.json()`: https://expressjs.com/en/5x/api.html#express.json
- The `curl` manual: https://curl.se/docs/manpage.html
