# Assignment 2: a spy agency, a REST API with login

You build the backend of a small spy agency: agents and their missions. A REST API lets you create, read, update and
delete missions, with JSON in and out. For VG the API has a login, and each agent reaches only their own missions:
need to know.

The deadline and the hand-in are in Canvas.

The exercises of week 5 (5-10 to 5-30) teach what G needs, on the films. VG builds on 5-40 and the exercises of
week 6 (6-10 to 6-40): PATCH, bcrypt, JWT, the login and rows of your own.

## Where and how

You solve the assignment in your own course repo. Create the directory `assignment/a2/` and these files and
directories in it, with exactly these names, since your solution is tested and graded from them:

```
assignment/a2/
├── README.md       how to set up and run your solution, in a few lines
├── report.md       your report, with the link to your video
├── .env.example    the variables your app needs, without your own secrets
├── db/
│   └── create.sql  creates the tables and fills them with data
├── app.js          the Express server
├── curl.sh         your requests to try the API by hand, with curl, or ...
├── bruno/          ... the same as a collection in Bruno: you choose one of them
└── src/            your own modules (database connection, queries, routes); name them as you like
```

Other files may go in `assignment/a2/` too, for example an image that your report shows.

The app reads these variables from `.env`; use exactly these names, since we run your solution with our own
`.env`:

```
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=student
DB_PASSWORD=
DB_DATABASE=a2
JWT_SECRET=
```

`JWT_SECRET` is for VG. `.env.example` has the same lines, with placeholders instead of your password and secret, and
is committed. Your own `.env` is a copy of it with your values, and is not committed.

Add a script to the `package.json` in the root of your repo:

```json
"a2": "node --env-file=assignment/a2/.env assignment/a2/app.js"
```

Then `npm run a2` starts the server, on `PORT` from `.env`. For VG you also need the packages `bcrypt` and
`jsonwebtoken`.

## The database

Use MariaDB or MySQL, the one you used in the exercises. Write in `README.md` which one, and its version: we run
your solution with the same.

Create the database `a2` yourself, as the user `student`; `db/create.sql` does not create it. Then load the file into
it. It drops the tables first (`DROP TABLE IF EXISTS`), so it can be loaded again to reset the data. It has two
tables:

| Table | Columns |
|---|---|
| `agent` | `id`, `username`, `password` (VG: a bcrypt hash) |
| `mission` | `id`, `codename`, `location`, `danger`, `briefing`, `agent_id` (a foreign key to `agent`) |

`danger` is a whole number from 1 to 5. The data: the agents `alice` (id 1) and `bob` (id 2), with the passwords
`alice-password` and `bob-password`, and at least two missions each. Make the missions up yourself.
For G the passwords may be plain text, and `JWT_SECRET` is left empty.

## Requirements for G

- [ ] `db/create.sql` creates both tables, with primary keys and the foreign key, and fills them as above.
- [ ] `app.js` has these routes, all with JSON in and out:

  | Route | Answer |
  |---|---|
  | `GET /api/missions` | 200 and all missions, as an array |
  | `GET /api/missions/:id` | 200 and the mission |
  | `POST /api/missions` | 201 and the new mission, with its `id` |
  | `PUT /api/missions/:id` | 200 and the updated mission |
  | `DELETE /api/missions/:id` | 200 and `{ "message": "..." }` |

  A mission has the keys `id`, `codename`, `location`, `danger`, `briefing` and `agent_id`, as in the table:

  ```json
  { "id": 1, "codename": "Nightfall", "location": "Oslo", "danger": 4, "briefing": "Tail the mole", "agent_id": 1 }
  ```

  `POST` and `PUT` take `codename`, `location`, `danger`, `briefing` and `agent_id` in the body. `location` and
  `briefing` may be left out; they are then `''`.

- [ ] Errors are answered with a status code and JSON with an error message, `{ "error": "codename is required" }`:
  - 404 for a mission that does not exist, on `GET`, `PUT` and `DELETE`.
  - 400 for an id that is not a whole number (`/api/missions/abc`).
  - 400 when `POST` or `PUT` has no `codename` (or an empty one), a `danger` that is not a whole number from 1 to 5,
    or an `agent_id` that does not exist. (For VG the agent comes from the token instead, so there the `agent_id`
    in the body is not used.)
  - 500 when something unexpected goes wrong, for example when the database is down, from an error handler; the
    server keeps running.
- [ ] Every SQL query that uses a value from the user has placeholders (`?`), never a value pasted into the SQL string.
- [ ] The code uses MariaDB (or MySQL) with `mysql2/promise`, `async`/`await`, ES modules and Express 5.
- [ ] The settings come from `.env`, with the names above; `.env.example` shows them, without your password and secret.
- [ ] `package.json` in the root of your repo has the script `a2` as above.
- [ ] Your requests, `curl.sh` or the Bruno collection in `bruno/`, make one request per route, and at least one that
  gives an error, against your running server. `curl.sh` runs with `bash assignment/a2/curl.sh`. The articles
  [curl](../doc/curl.md) and [Bruno](../doc/bruno.md) show how.
- [ ] `README.md` says which database you use (MariaDB or MySQL, and its version), how to create it, and how to run your
  solution.
- [ ] `npm run check` passes for your whole repo (ESLint, Prettier and the tests).
- [ ] `report.md` covers the points under [Report and video](#report-and-video), with the link to your video.

## Requirements for VG

All of G, and:

- [ ] `POST /api/login` with `{ "username": "alice", "password": "alice-password" }` answers `{ "token": "..." }`, a
  JWT that expires. The passwords in the database are bcrypt hashes. A wrong username or password gives 401.
- [ ] All `/api/missions` routes need the header `Authorization: Bearer <token>`. Without a token, or with a token
  that is wrong or has expired, they answer 401 with an error message.
- [ ] Each agent reaches only their own missions: `GET /api/missions` gives the agent's own missions, a new mission
  belongs to the agent in the token (not to an `agent_id` in the body), and another agent's mission answers 404.
- [ ] `PATCH /api/missions/:id` changes only the fields in the body, for example `{ "danger": 5 }`, and answers 200
  and the updated mission. It checks the values as `PUT` does: a bad value, or a body with none of `codename`,
  `location`, `danger` and `briefing`, gives 400; a mission that does not exist gives 404.
- [ ] Your requests log in first and use the token, and have a request for `PATCH` too.
- [ ] Your report explains the login flow: what is in the token, where it is checked, and why the password is hashed.

## Report and video

`report.md` is about one A4 page:

- What went well, and what would you do differently next time?
- Your API: how a request goes through your code, from the route to the database and back.
- For VG: the login flow.

The video meets the requirements in [A video of your solution](../doc/video.md): your voice and your face, about 7
minutes, in four parts. For this assignment:

- **The demonstration:** run your requests against your server and show that each route answers as the requirements say,
  the errors too. For VG: log in, and show a request without a token and one for another agent's mission.
- **The code:** follow one request through your code, from the route to the database and back. For VG: the login
  route and where the token is checked.

Put the link in `report.md`; the video must open for the teacher without logging in.

## Check your solution

`exercise/check/a2.bash` checks a part of the requirements: that the files are where they should be, that the routes
answer as they should, for G and for VG, and that `npm run check` passes.

Start your database, load `db/create.sql`, and run the script from the root of your repo:

```bash
bash exercise/check/a2.bash
```

It starts your server on a port of its own and stops it again when it is done. It changes none of your files; the
missions it adds, it deletes again.

The script does not grade your solution: the code, the report and the video are looked at too, so go through the
requirements again before you hand in.

## Grading

Assignment 2 is graded U, G or VG:

- **G**: every requirement for G is met.
- **VG**: every requirement for G and for VG is met.
- **U**: something that G requires is missing. You get feedback on what, and hand in again.

Together with Assignment 1 it makes up module 2 of the examination, the programming assignments, graded U/G/VG. The
video is the oral part of the module. VG on the course requires VG on module 2.

## Hand in

1. Commit, and tag your solution: `git tag a2`. If you have a remote of your own, `git push --tags` too.
2. In Canvas, hand in either the link to your repo (if it is on GitHub or GitLab, open to the teacher), or a zip made
   from the tag:

   ```bash
   git archive -o a2.zip a2
   ```

If you hand in again after feedback, move the tag to your latest commit with `git tag -f a2`, and hand in again. If you
have a remote of your own, replace the tag there too with `git push -f --tags`.
