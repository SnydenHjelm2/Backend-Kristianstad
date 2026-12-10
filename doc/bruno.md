<!-- article: bruno.md -->
# Bruno: an API client that saves requests as files

[curl](curl.md) sends a request from the terminal. **Bruno** does the same in a window: you fill in the method, the
URL, the headers and the body, press send, and see the answer with its status, headers and time, the JSON formatted
as a tree. This article shows how Bruno works, how a collection is kept in the repo, and the things you use most.

## What Bruno is

Bruno is a free and open source API client, in the same family as Postman and Insomnia. It was started in 2021 by
Anoop M D, who wanted a client that works offline and does not keep your requests in someone else's cloud. Two things
set it apart:

- **No account, no cloud.** Everything is on your computer.
- **A collection is a directory of text files.** Each request is a small file, `.bru`, so the requests are committed
  with the code, show up in `git diff`, and are read like code. Anyone who clones the repo has them.

## Install

Download the desktop app for Windows, macOS or Linux from https://www.usebruno.com/. There is also a VS Code
extension, if you prefer to stay in the editor; it reads the same files.

## A collection in the repo

Create Collection asks for a name and a location. Bruno makes a directory with the name of the collection in that
location: with the name `bruno` and the location of your project, you get `bruno/` in the repo. A collection with an
environment and a few requests looks like this:

```
bruno/
├── bruno.json              the collection: its name and settings
├── environments/
│   └── local.bru           baseUrl = http://localhost:3000
├── films/                  a folder of requests
│   ├── get-films.bru
│   ├── get-film.bru
│   └── post-film.bru
└── login.bru
```

A request file is short, and readable without Bruno:

```
meta {
  name: get-film
  type: http
  seq: 2
}

get {
  url: {{baseUrl}}/api/films/1
  body: none
  auth: none
}
```

Commit the directory as any other code: `git add bruno/`.

## Environments and variables

Write `{{baseUrl}}` instead of `http://localhost:3000` in the URLs. The value comes from an *environment*, made in the
Environments menu of the collection:

| Variable | Value |
|---|---|
| `baseUrl` | `http://localhost:3000` |

Select the environment in the corner of the window. Another port, or a server on the internet, is then one change in
one place, not one in each request. Without an environment selected, `{{baseUrl}}` is empty and every request fails.

## Sending requests

- **Params:** the query string as a table. Bruno writes `?min_rating=8&search=the` from it and encodes the values;
  untick a row to leave it out.
- **Body:** choose JSON and write the object. Bruno adds `Content-Type: application/json`.
- **Headers:** any header of your own.
- **Auth:** Bearer Token, with the token or a variable `{{token}}`.

The answer has its own tabs: the body, the headers (look for `Content-Type`, and `X-Powered-By`), and the timeline,
which shows what was sent, as `curl -v` does.

## A token from the login

To call routes that need a login, run the login request, copy the token, and paste it in. Or let the login request do
it: in its Vars tab, under Post Response, set a variable from the answer:

| Name | Expr |
|---|---|
| `token` | `res.body.token` |

The other requests use Auth, Bearer Token, `{{token}}`. Run the login once, and they all have the new token.

## Secrets

The `.bru` files are committed, so they must hold no password or secret. Two ways:

- Tick **Secret** on a variable in the environment: its value is kept by Bruno on your computer, not in the file.
- Or read it from a `.env` file in the collection directory, as `{{process.env.PASSWORD}}`, and keep that `.env` out
  of Git, as the one of your app.

The users and passwords of a test database, made for trying, are usually fine to commit; a real password never.

## Tests: is the answer right?

The Assert tab of a request checks the answer:

| Expr | Operator | Value |
|---|---|---|
| `res.status` | `eq` | `200` |
| `res.body.title` | `eq` | `Spirited Away` |

The Runner runs every request in the collection, in order, and shows which assertions pass. From the terminal, the
same with the Bruno CLI:

```bash
npm install --save-dev @usebruno/cli
cd bruno && npx bru run --env local
```

## curl or Bruno?

Both send the same HTTP; the server cannot tell the difference. Use what fits:

| | curl | Bruno |
|---|---|---|
| Is | a command in the terminal | a program with a window |
| Good for | a quick try, a script, a line in a text or a README | reading answers, many requests, showing an API to others, a video |
| Saved as | a shell script, `curl.sh` | a directory of `.bru` files |
| Runs in | any terminal, a server, CI | the app, or the CLI |

Learn curl: it is everywhere, also on a server without a window. Add Bruno when the API grows and you want to see it.

## Read more

- Bruno: https://www.usebruno.com/
- The documentation: https://docs.usebruno.com/
- The source code: https://github.com/usebruno/bruno
