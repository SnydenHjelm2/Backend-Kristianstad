# 6-10 Passwords with bcrypt: hash, never store (optional, for VG)

*Optional, for VG.* The login of Assignment 2 is a VG requirement, and it starts here.

A login needs passwords in the database. If they are stored as they are, anyone who gets a copy of the database
has every password, and people use the same password in many places. So a password is stored as a *hash*. In this
exercise you make hashes with `bcrypt`, check a password against one, and write a small program that makes a hash
for a `create.sql`.

When you are done, your repo has:

```
practice/6-10/
├── bcrypt.test.js   what bcrypt does, as tests
└── hash.js          makes a hash of a password
```

## Background: a hash, a salt and a cost

A *hash* is computed from the password, and the password cannot be computed back from it. To check a login, the
password the user types is hashed in the same way, and compared with the stored hash.

- **Not encryption.** Encrypted data can be decrypted with the key. A hash has no key and cannot be turned back.
- **The salt.** bcrypt adds a random *salt* before it hashes, so the same password gives a new hash each time, and
  two users with the same password do not get the same hash. The salt is stored in the hash itself.
- **The cost.** bcrypt is slow on purpose: the cost, `10` here, says how many rounds it runs. One login waits a
  fraction of a second, but someone trying billions of passwords against a stolen hash is slowed down as much.

A bcrypt hash looks like this, with the version, the cost, the salt and the hash after each other:

```
$2b$10$utCiqD6lcZRfqNWr3rWxc.a4XRjONcgR7Jwl8qzm399QXq4mvMKli
```

## 1. Install bcrypt

```bash
npm install bcrypt
```

It goes into `dependencies` in `package.json`, as `express` and `mysql2` did.

npm may warn that `bcrypt` "has install scripts not yet covered by allowScripts". It is only a notice: the install
worked if the tests in step 2 pass. Leave it, you do not need to approve anything.

## 2. What bcrypt does, as tests

Create `practice/6-10/bcrypt.test.js`. The tests do not test your code; they show how `bcrypt` behaves, and you can
read them as its documentation:

```js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcrypt'

test('a hash is not the password, and starts with $2b$', async () => {
  const hash = await bcrypt.hash('anna-password', 10)
  assert.notEqual(hash, 'anna-password')
  assert.ok(hash.startsWith('$2b$10$'))
})

test('the same password gives a new hash each time: the salt', async () => {
  const first = await bcrypt.hash('anna-password', 10)
  const second = await bcrypt.hash('anna-password', 10)
  assert.notEqual(first, second)
})

test('compare() tells the right password from a wrong one', async () => {
  const hash = await bcrypt.hash('anna-password', 10)
  assert.equal(await bcrypt.compare('anna-password', hash), true)
  assert.equal(await bcrypt.compare('wrong-password', hash), false)
})
```

Run them:

```bash
npm test -- practice/6-10
```

The top of the output lists the three tests, and a summary below them:

```text
✔ a hash is not the password, and starts with $2b$
✔ the same password gives a new hash each time: the salt
✔ compare() tells the right password from a wrong one
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
```

Each line also shows how long the test took. `hash()` and `compare()` are `async`, since they take time.

## 3. A hash for create.sql

The users in a `create.sql` need hashes, not passwords. Create `practice/6-10/hash.js`, a program that hashes the
password given on the command line:

```js
import bcrypt from 'bcrypt'

// Hash the password given on the command line: node practice/6-10/hash.js anna-password
const password = process.argv[2]
if (!password) {
  console.error('Usage: node practice/6-10/hash.js <password>')
  process.exit(1)
}

const hash = await bcrypt.hash(password, 10)
console.log(hash)
```

1. Run it with a password:

   ```bash
   node practice/6-10/hash.js anna-password
   ```

   It prints one line, a hash that starts with `$2b$10$`. The rest differs each time, so yours is not this one:

   ```text
   $2b$10$iLPalK49.ON04v2ZywGDmupItnpra0QQUe1hlB3RxzCwCY/PAKVby
   ```

2. Run it once more. You get another hash, since the salt is new, and both are right for the password.

3. A hash goes into an `INSERT` as a string, with single quotes around it. 6-30 does that, with a hash for each user.

## Check and commit

```bash
npm run check
git add package.json package-lock.json practice/6-10
git commit -m "6-10 Passwords with bcrypt"
```

If you have a remote of your own, push with `git push`.

### Verify

- [ ] The tests in `bcrypt.test.js` pass.
- [ ] `node practice/6-10/hash.js some-password` prints a hash that starts with `$2b$10$`.
- [ ] You can say why a password is hashed and not encrypted, and what the salt is for.

<details>
<summary><code>npm install bcrypt</code> fails</summary>

`bcrypt` comes with a compiled part for the common systems. If none fits yours, use `bcryptjs` instead
(`npm install bcryptjs`, `import bcrypt from 'bcryptjs'`): written in JavaScript only, slower, and with the same
`hash()` and `compare()`.

</details>

## Read more

- Password storage, the OWASP cheat sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- `bcrypt` on npm: https://www.npmjs.com/package/bcrypt
