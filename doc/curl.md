<!-- article: curl.md -->
# curl: HTTP from the terminal

`curl` sends a request to a URL and prints the answer. It is the quickest way to try a web server or an API: no
browser, no program to install in most cases, and the command can be saved in a script and run again. This article
tells where curl comes from, and collects the commands you use most when you build a back-end.

## A Swedish program in billions of devices

curl is written by **Daniel Stenberg**, a programmer in Stockholm. It started in 1996 as a small tool, *httpget*, to
fetch currency rates for an IRC bot. It soon handled more than HTTP, was renamed *urlget*, and in March 1998 got the
name **curl**, "client for URLs" (say it "see URL").

curl is open source and has had thousands of contributors, but Daniel Stenberg still leads it. The part that does the
work, the library *libcurl*, is built into cars, TVs, phones, game consoles and most operating systems; it is often
said to run in more than twenty billion installations. It also flew on Mars, in the software of the helicopter
*Ingenuity*. In 2017 Daniel Stenberg received the Polhem Prize, the oldest engineering prize in Sweden, for curl.

## Is it installed?

```bash
curl --version
```

- **Linux and macOS:** curl is there from the start.
- **Windows:** `curl.exe` comes with Windows 10 and 11, and Git Bash has its own. In the old *Windows PowerShell*,
  `curl` is a name for another command, `Invoke-WebRequest`, with other options: write `curl.exe` there, or use Git
  Bash.

## The most common commands

The examples ask a server on your own computer, `localhost`, at the port in the variable `PORT`. Set it once in the
terminal, to the port your server listens on:

```bash
export PORT=3000
```

The shell puts in the value wherever `$PORT` is written, so `localhost:$PORT` becomes `localhost:3000`. Another port
is then one change, not one in each command. The variable lives until you close the terminal, and `export` makes it
reach a script too.

### GET: fetch something

```bash
curl localhost:$PORT/api/films
curl -s localhost:$PORT/api/films
```

`-s` (silent) hides the progress meter, which otherwise shows up when the answer is piped on. curl adds no newline
after the answer, so the prompt may end up on the same line.

### A query string

```bash
curl -s "localhost:$PORT/api/films?min_rating=8&search=the"
curl -s --get --data-urlencode 'search=Lady Bird' localhost:$PORT/api/films
```

Put the URL in double quotes when it has a `?` or a `&`: the shell treats them as its own otherwise. Double, not
single, quotes, so that `$PORT` is still replaced. `--get` with
`--data-urlencode` builds the query string for you, and encodes spaces and other characters.

### See the status and the headers

```bash
curl -s -i localhost:$PORT/api/films/1      # the status line and the headers, then the body
curl -s -I localhost:$PORT/                 # only the headers (a HEAD request)
curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/api/films/42   # only the status code
```

`-i` is the one to use most: a `404` or a `500` is easy to miss in the body alone.

### POST with a JSON body

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Lady Bird","year":2017}' localhost:$PORT/api/films
```

- `-X` sets the method. `-d` alone makes it a `POST` too, but writing `-X POST` says what you mean.
- `-H` adds a header. Without `Content-Type: application/json` the server does not know the body is JSON, and
  `express.json()` leaves it alone.
- Use single quotes around the JSON in bash, so the double quotes inside stay as they are.
- `--json '{"title":"Lady Bird"}'` (curl 7.82 or later) sets the method, the body and both JSON headers at once.

A body from a file:

```bash
curl -s -X POST -H 'Content-Type: application/json' -d @film.json localhost:$PORT/api/films
```

### PUT, PATCH and DELETE

```bash
curl -s -X PUT -H 'Content-Type: application/json' \
  -d '{"title":"Spirited Away","year":2001,"rating":8.6}' localhost:$PORT/api/films/1
curl -s -X PATCH -H 'Content-Type: application/json' -d '{"rating":8.7}' localhost:$PORT/api/films/1
curl -s -X DELETE localhost:$PORT/api/films/7
```

### A form, as a browser sends it

```bash
curl -s -d 'username=anna&password=secret' localhost:$PORT/login
```

Without `-H`, `-d` sends `Content-Type: application/x-www-form-urlencoded`, the same as an HTML form.
`express.urlencoded()` reads it.

### A token in a header

```bash
curl -s -H "Authorization: Bearer $TOKEN" localhost:$PORT/api/me
```

Double quotes here, so the shell puts in the value of `$TOKEN`. Keep the token in a variable rather than pasting it
into each command.

### Cookies

```bash
curl -s -c cookies.txt -d 'username=anna&password=secret' localhost:$PORT/login   # save the cookies
curl -s -b cookies.txt localhost:$PORT/profile                                    # send them
```

### Follow a redirect

```bash
curl -s -L localhost:$PORT/old-page
```

Without `-L`, curl shows the `302` and stops; a browser would go on to the new address.

### See everything: -v

```bash
curl -v localhost:$PORT/api/films/1
```

`-v` (verbose) shows the whole conversation: the lines starting with `>` are what curl sent, with `<` what came back.
Use it when you wonder what was actually sent.

### Pretty JSON

```bash
curl -s localhost:$PORT/api/films | jq
```

`jq` formats and colours JSON, and can pick out parts of it: `jq '.[0].title'`. It is a program of its own; install it
with your package manager, or leave it out.

## A script of requests

Commands you run again and again belong in a file. A small script with one request per route tries the whole API in
one go, and it is easy to read for someone else:

```bash
#!/usr/bin/env bash
# Try the film API: one request per route. Start the server first.
url=localhost:${PORT:-3000}/api

echo '--- GET /films'
curl -s "$url/films"; echo

echo '--- GET /films/42, not found'
curl -s -i "$url/films/42"; echo

echo '--- POST /films'
curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Lady Bird","year":2017}' "$url/films"; echo
```

Run it with `bash curl.sh`. `${PORT:-3000}` is the value of `PORT`, or 3000 when it is not set. The `echo` after
each request ends the line.

## Short reference

| Option | What it does |
|---|---|
| `-s` | silent: no progress meter |
| `-i` | include the status line and the headers |
| `-I` | only the headers (`HEAD`) |
| `-v` | verbose: everything that is sent and received |
| `-X METHOD` | the method: `POST`, `PUT`, `PATCH`, `DELETE` |
| `-H 'Name: value'` | a header |
| `-d 'data'`, `-d @file` | a body, from the text or from a file |
| `--json 'data'` | a JSON body, with its headers |
| `--get --data-urlencode 'k=v'` | an encoded query string |
| `-o file` | save the answer in a file |
| `-L` | follow redirects |
| `-c file`, `-b file` | save cookies, send cookies |
| `-w '%{http_code}'` | print facts about the request, here the status code |

## Read more

- The curl home page, with the manual: https://curl.se/
- *Everything curl*, the free book by Daniel Stenberg: https://everything.curl.dev/
- The history of curl, by its author: https://curl.se/docs/history.html
- Daniel Stenberg's blog: https://daniel.haxx.se/blog/
