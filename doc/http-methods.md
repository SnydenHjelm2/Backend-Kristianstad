<!-- article: http-methods.md -->
# HTTP: requests, methods and answers

Everything a web server does starts with an HTTP request and ends with an answer. This article goes through the
basics: what a request and an answer are made of, the methods and what each one means, and the headers and the body.
The examples use [curl](curl.md) against a server on `localhost:3000`.

## A request and an answer

HTTP is a conversation in plain text. The client (a browser, curl, a program) sends a **request**, and the server
sends back an **answer**, also called a response. Then the conversation is over: the server does not remember the
client until the next request. HTTP is *stateless*.

See both with `curl -v`:

```bash
curl -v localhost:3000/api/films/1
```

The lines starting with `>` are the request:

```text
> GET /api/films/1 HTTP/1.1
> Host: localhost:3000
> User-Agent: curl/8.5.0
> Accept: */*
```

and the lines starting with `<` the answer, then its body:

```text
< HTTP/1.1 200 OK
< Content-Type: application/json; charset=utf-8
< Content-Length: 66
<
{"id":1,"title":"Spirited Away","year":2001,"rating":8.6}
```

| Part | In the request | In the answer |
|---|---|---|
| First line | the **method**, the **path**, the version | the version, the **status code** and its text |
| Headers | `Name: value`, one per line | the same |
| An empty line | | |
| Body | data sent to the server, optional | the content: HTML, JSON, an image |

## The URL

```text
http://localhost:3000/api/films?min_rating=8&search=the
```

| Part | Here | Says |
|---|---|---|
| Scheme | `http` | how to talk: `http`, or `https` encrypted |
| Host and port | `localhost:3000` | which server; the port is 80 for http and 443 for https when left out |
| Path | `/api/films` | what on the server: a page, a file, a resource |
| Query string | `?min_rating=8&search=the` | extra values, `name=value` joined by `&`: filters, search, page |

The path and the query string are what the server sees; in Express, `req.path` and `req.query`.

## The methods

The method says what the client wants done with the thing at the path. The path is a noun, the method the verb.

| Method | Means | Body in the request |
|---|---|---|
| `GET` | read: give me this | no |
| `POST` | create something new, or do something | yes |
| `PUT` | replace this with what I send, all of it | yes |
| `PATCH` | change only these fields | yes |
| `DELETE` | remove this | no |
| `HEAD` | as `GET`, but only the headers | no |
| `OPTIONS` | which methods may I use here | no |

The first five are the ones you write routes for. `HEAD` and `OPTIONS` are mostly answered by the framework.

```bash
curl -s localhost:3000/api/films/1
curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird","year":2017}' localhost:3000/api/films
curl -s -X PUT -H 'Content-Type: application/json' -d '{"title":"Lady Bird","year":2017,"rating":7.4}' \
  localhost:3000/api/films/7
curl -s -X PATCH -H 'Content-Type: application/json' -d '{"rating":7.5}' localhost:3000/api/films/7
curl -s -X DELETE localhost:3000/api/films/7
```

A browser sends `GET` when you follow a link or type a URL, and `GET` or `POST` from a form. The other methods are
sent from code: JavaScript with `fetch()`, a program, curl.

### PUT or PATCH

`PUT` replaces the whole thing: a field left out of the body is gone, or the server says 400. `PATCH` changes only the
fields in the body. To change the rating of a film, `PATCH` with `{"rating":7.5}`; with `PUT` the client must send
the title and the year too.

### POST or PUT to create

With `POST` to a collection, `POST /api/films`, the server picks the id of the new thing and says which it was. `PUT`
to an address of its own, `PUT /api/films/7`, would create the thing with the id the client chose. Most APIs create
with `POST`.

## Safe and idempotent

Two words that say what a method may do, and that the rest of the web counts on:

- **Safe:** it only reads, nothing changes on the server. `GET`, `HEAD` and `OPTIONS` are safe. A browser, a cache or
  a search engine may send them at any time, so a `GET` must never delete or change anything.
- **Idempotent:** sending it twice gives the same result as sending it once. `PUT` and `DELETE` are, besides the safe
  ones: delete film 7 twice, and it is still deleted (the second answer may be 404, but nothing more changed).
  `POST` is not: two `POST`s create two films.

| Method | Safe | Idempotent |
|---|---|---|
| `GET`, `HEAD`, `OPTIONS` | yes | yes |
| `PUT`, `DELETE` | no | yes |
| `POST`, `PATCH` | no | no |

That is why a browser asks before it sends a form again on reload: it is a `POST`.

## Headers

Headers are facts about the request or the answer. Some you meet early:

| Header | In | Says |
|---|---|---|
| `Content-Type` | both | what the body is: `application/json`, `text/html`, `application/x-www-form-urlencoded` |
| `Accept` | request | what the client wants back |
| `Authorization` | request | who the client is: `Bearer <token>` |
| `Cookie`, `Set-Cookie` | request, answer | a cookie the client sends back, a cookie the server sets |
| `Location` | answer | where to go, with a redirect (3xx) or a new resource (201) |
| `Content-Length` | both | the size of the body in bytes |

Without `Content-Type: application/json` a server does not know the body is JSON. In Express, `express.json()`
reads a body only when that header is there; otherwise `req.body` stays `undefined`.

## The body

- A request body is sent with `POST`, `PUT` and `PATCH`. In an API it is usually JSON; from an HTML form it is
  `title=Lady+Bird&year=2017`.
- An answer has a body for almost everything: the page, the JSON, an error message.
- `GET` and `DELETE` send no body. Values for them go in the path (`/api/films/7`) or the query string
  (`?search=the`).

## The status code

The first line of the answer says how it went, with a number. The first digit gives the group:

| Group | Means | Common |
|---|---|---|
| 1xx | wait, more is coming | rare |
| 2xx | it worked | 200 OK, 201 Created, 204 No Content |
| 3xx | look elsewhere | 301 Moved Permanently, 302 Found, 304 Not Modified |
| 4xx | the client did wrong | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found |
| 5xx | the server failed | 500 Internal Server Error, 503 Service Unavailable |

A 4xx means: change the request. A 5xx means: the server has a bug or a problem, and the same request may work later.
Which code to use when in an API is in [A REST API](rest-api.md).

## Read more

- An overview of HTTP, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview
- HTTP request methods, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods
- HTTP headers, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers
- The standard, *HTTP Semantics*, RFC 9110: https://www.rfc-editor.org/rfc/rfc9110
