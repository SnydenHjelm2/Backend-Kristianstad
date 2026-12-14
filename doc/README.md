# Articles

Articles and reading instructions, added week by week. The exercises link to them under "Read more".
The five general articles (HTTP, REST, curl, Bruno, mysql2) are copies of shared masters, named on their first line.

## For all weeks

| Article | What it is about |
|---|---|
| [Troubleshooting](troubleshooting.md) | Problems that show up in more than one exercise: the tools, the server and the port, imports, Git |
| [A video of your solution](video.md) | The requirements on the video of an assignment, and how you record and share it |
| [HTTP: requests, methods and answers](http-methods.md) | A request and an answer, the URL, the methods, safe and idempotent, headers, the body, the status code |
| [A REST API](rest-api.md) | Resources, a collection and its items, the routes by method and URL, the status codes you need, errors as JSON |
| [curl: HTTP from the terminal](curl.md) | Where curl comes from, and the commands you use most: GET, the status and headers, a JSON body, the methods, a token, cookies, a script of requests |
| [Bruno: an API client](bruno.md) | Requests in a window, saved as files in the repo: a collection, environments, a token from the login, secrets, tests, curl or Bruno |

## Week 1

| Article | What it is about |
|---|---|
| [ES modules in Node.js](es-modules.md) | `import` and `export`, named and default exports, the path in `import`, ESM and CommonJS (`require`) side by side |
| [Testing with Node.js](testing-with-node.md) | `node:test` and `node:assert`, reading the output, hooks, async tests, testing a web server with `fetch()` |

## Week 2

| Article | What it is about |
|---|---|
| [Express 5 in short](express-5.md) | The app and the server, a request through middleware and routes, `req.params`, `req.query`, `req.body`, the answer, a router, `async` routes and the error handler, static files and EJS, testing the app |

## Week 3

| Article | What it is about |
|---|---|
| [Install MariaDB](mariadb-install.md) | The server and the client, installing on Windows, macOS and Linux, starting and stopping the server, logging in as root, MySQL instead |
| [MariaDB in Docker](mariadb-docker.md) | Instead of installing MariaDB: a container with Docker Compose, `compose.yaml`, a terminal in the container |
| [Node.js with MariaDB](mysql2.md) | The mysql2 package: the settings in `.env`, a pool, placeholders and SQL injection, rows and results, errors, in Express |
