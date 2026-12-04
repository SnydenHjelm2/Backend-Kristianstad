<!-- article: rest-api.md -->
# A REST API: resources, methods and status codes

An API lets a program use another program. A *web API* does it over HTTP: the client sends a request to a URL, and
gets data back, usually JSON. Most web APIs are built in the style called **REST**. This article shows how one is
laid out: resources and collections, which method and URL does what, which status code to answer, and how errors
look. It assumes the basics in [HTTP: requests, methods and answers](http-methods.md).

## REST in short

REST, *representational state transfer*, was described by Roy Fielding in his doctoral thesis in 2000; he was one of
the authors of the HTTP standard. In practice "a REST API" means an API that uses HTTP the way it was meant:

- **Resources** are the things of the API, the nouns: films, users, orders. Each has a URL of its own.
- **Methods** are the verbs: `GET` reads, `POST` creates, `PUT` and `PATCH` change, `DELETE` removes. There are no
  verbs in the URLs.
- **Status codes** say how it went: 200, 201, 404, 400.
- **Representations:** the client gets a copy of the resource, as JSON, not the resource itself.
- **Stateless:** each request carries all it needs, a token too. The server keeps no session between requests.

## A collection and its items

A resource comes as a **collection**, all the films, with an **item** for each film below it:

```text
/api/films       the collection
/api/films/7     one item, the film with id 7
```

- The collection is plural: `/films`, not `/film`.
- The id is in the path, not in the query string: `/films/7`, not `/films?id=7`.
- Lowercase, words joined with `-`: `/api/film-reviews`.
- A prefix such as `/api/` keeps the API apart from the web pages of the same server. Some put a version in it too,
  `/api/v1/`.

## The routes: method and URL

Five routes cover reading and writing a collection, often called CRUD: create, read, update, delete.

| Request | Does | Body in | Answer when it works |
|---|---|---|---|
| `GET /api/films` | read the whole collection | | 200 and an array |
| `GET /api/films/7` | read one item | | 200 and the item |
| `POST /api/films` | create an item in the collection | the new item, no id | 201 and the item, with its new id |
| `PUT /api/films/7` | replace the item | the whole item | 200 and the item |
| `PATCH /api/films/7` | change some fields of the item | the fields to change | 200 and the item |
| `DELETE /api/films/7` | delete the item | | 200 and a message, or 204 and nothing |

The same URL does different things with different methods. `POST` goes to the collection, since the item has no id
yet; the server gives it one.

```bash
curl -s -i -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird","year":2017}' localhost:3000/api/films
```

```text
HTTP/1.1 201 Created
Location: /api/films/7
Content-Type: application/json; charset=utf-8

{"id":7,"title":"Lady Bird","year":2017,"rating":null}
```

### Filter, sort and page

Read only some of the collection with the query string, on the collection's URL:

```text
GET /api/films?min_rating=8
GET /api/films?search=the&sort=year
GET /api/films?page=2&limit=20
```

A filter that matches nothing gives 200 and an empty array, `[]`: the collection is there, it just has nothing that
matches. Not 404.

### Related resources

An item that belongs to another can have a path below it:

```text
GET /api/directors/1/films     the films of director 1
GET /api/films/7/reviews       the reviews of film 7
```

One level down is usually enough. Deeper than that, use a filter: `GET /api/reviews?film_id=7`.

## The status codes you need

A handful cover almost every answer of an API:

| Code | Name | When |
|---|---|---|
| 200 | OK | a `GET`, `PUT`, `PATCH` or `DELETE` that worked, with a body |
| 201 | Created | a `POST` that created an item; the body is the new item |
| 204 | No Content | it worked, and there is no body: often for `DELETE` |
| 400 | Bad Request | the request is wrong: a bad id, a missing field, a value of the wrong type |
| 401 | Unauthorized | not logged in: no token, a wrong one, or one that expired |
| 403 | Forbidden | logged in, but not allowed to do this |
| 404 | Not Found | there is no such item, or no such route |
| 409 | Conflict | it clashes with what is there: a username that is taken |
| 500 | Internal Server Error | the server failed: a bug, the database is down |

How to choose:

- **400 or 404:** `/api/films/abc` is 400, the id can never be right. `/api/films/42` is 404, the id is fine but there
  is no such film.
- **401 or 403:** 401 says "log in first", 403 "you are logged in, and still not allowed".
- **403 or 404:** for an item that belongs to someone else, many APIs answer 404, so that the answer does not tell
  that it exists.
- **200 or 204 after DELETE:** both are right. 200 lets you send a message; 204 has no body at all.
- **500** is never chosen on purpose: it is what an error handler answers when something threw. It tells the client
  nothing about the code.

## Errors as JSON

An API answers errors in JSON too, the same shape every time, so the client can show the message:

```json
{ "error": "Film 42 not found" }
```

- The status code says what kind of error; the message says what, for a human.
- Never a stack trace or an SQL error in the answer: it shows the inside of the server to anyone. Log it on the
  server, and answer 500 with a short message.
- Check what comes in before it is used, and answer 400 with what was wrong: `"year must be a whole number"`.

## What the answer looks like

- JSON, with `Content-Type: application/json`. In Express, `res.json()` does both.
- The collection is an array, an item an object. The same names of fields everywhere, as in the database or chosen
  for the API: `director_id` or `directorId`, but one of them.
- The answer to a create or a change is the item as it is now, with its id, so the client need not ask again.

## Try the API

Write the requests down, one per route, and at least one that gives each error, so the whole API can be tried again
after a change:

- a script with [curl](curl.md), `curl.sh`,
- or a collection in [Bruno](bruno.md), committed with the code.

## Read more

- HTTP response status codes, MDN: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- REST, the chapter of Roy Fielding's thesis: https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm
- Best practices for REST API design, Stack Overflow blog:
  https://stackoverflow.blog/2020/03/02/best-practices-for-rest-api-design/
- Microsoft's guide to web API design: https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
