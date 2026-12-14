// Assignment 2: checks of the API for VG (login with a JWT, each agent reaches only their own missions, PATCH). Run by
// exercise/check/a2.bash, or by hand against your running server, from the root of your repo:
//   BASE_URL=http://localhost:3000 node --test exercise/check/a2-vg.js
import { test, before } from 'node:test'
import assert from 'node:assert/strict'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const tokens = {}

async function call(method, path, { token, data } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: data === undefined || method === 'GET' ? undefined : JSON.stringify(data),
  })
  const body = res.headers.get('content-type')?.includes('application/json')
    ? await res.json()
    : await res.text()
  return { status: res.status, body }
}

function assertError(body) {
  assert.equal(typeof body?.error, 'string', 'the body is JSON with an error message')
}

const mission = { codename: 'Need to know', location: 'Prague', danger: 3, briefing: '' }

before(async () => {
  for (const name of ['alice', 'bob']) {
    const { body } = await call('POST', '/api/login', {
      data: { username: name, password: `${name}-password` },
    })
    tokens[name] = body?.token
  }
})

test('POST /api/login gives a JWT that expires', () => {
  assert.equal(typeof tokens.alice, 'string', 'alice gets { "token": "..." }')
  const parts = tokens.alice.split('.')
  assert.equal(parts.length, 3, 'a JWT has three parts')
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString())
  assert.equal(typeof payload.exp, 'number', 'the token has an expiry time (exp)')
})

test('POST /api/login gives 401 for a wrong password or an unknown agent', async () => {
  for (const data of [
    { username: 'alice', password: 'wrong' },
    { username: 'nobody', password: 'alice-password' },
  ]) {
    const { status, body } = await call('POST', '/api/login', { data })
    assert.equal(status, 401, JSON.stringify(data))
    assertError(body)
  }
})

test('the mission routes give 401 without a token or with a bad token', async () => {
  for (const token of [undefined, 'not.a.token', `${tokens.alice}x`]) {
    for (const [method, path] of [
      ['GET', '/api/missions'],
      ['GET', '/api/missions/1'],
      ['POST', '/api/missions'],
      ['PUT', '/api/missions/1'],
      ['PATCH', '/api/missions/1'],
      ['DELETE', '/api/missions/1'],
    ]) {
      const { status, body } = await call(method, path, { token, data: mission })
      assert.equal(status, 401, `${method} ${path} with the token ${token}`)
      assertError(body)
    }
  }
})

test('a new mission belongs to the agent in the token, whatever the body says', async () => {
  const { status, body } = await call('POST', '/api/missions', {
    token: tokens.alice,
    data: { ...mission, agent_id: 2 },
  })
  assert.equal(status, 201)
  assert.equal(body.agent_id, 1, 'alice has the agent id 1')
  await call('DELETE', `/api/missions/${body.id}`, { token: tokens.alice })
})

test('an agent sees and changes only their own missions', async () => {
  const { body: created } = await call('POST', '/api/missions', {
    token: tokens.alice,
    data: mission,
  })
  const path = `/api/missions/${created.id}`

  const list = await call('GET', '/api/missions', { token: tokens.bob })
  assert.equal(list.status, 200)
  assert.ok(list.body.length > 0, 'bob has missions of his own')
  assert.ok(
    list.body.every((m) => m.agent_id === 2),
    'bob gets only his own missions'
  )

  for (const method of ['GET', 'PUT', 'PATCH', 'DELETE']) {
    const { status, body } = await call(method, path, {
      token: tokens.bob,
      data: { ...mission, codename: 'Taken over' },
    })
    assert.equal(status, 404, `bob ${method} alice's mission`)
    assertError(body)
  }

  const still = await call('GET', path, { token: tokens.alice })
  assert.equal(still.body.codename, mission.codename, 'the mission is unchanged')
  await call('DELETE', path, { token: tokens.alice })
})

test('PATCH /api/missions/:id changes only the fields in the body', async () => {
  const { body: created } = await call('POST', '/api/missions', {
    token: tokens.alice,
    data: { ...mission, briefing: 'Keep this' },
  })
  const path = `/api/missions/${created.id}`

  const { status, body } = await call('PATCH', path, { token: tokens.alice, data: { danger: 5 } })
  assert.equal(status, 200)
  assert.equal(body.danger, 5, 'the danger is changed')
  assert.equal(body.codename, mission.codename, 'the codename is kept')
  assert.equal(body.briefing, 'Keep this', 'the briefing is kept')

  const read = await call('GET', path, { token: tokens.alice })
  assert.equal(read.body.danger, 5, 'the change is saved')
  await call('DELETE', path, { token: tokens.alice })
})

test('PATCH gives 400 for a bad value or an empty body, and 404 for a mission that does not exist', async () => {
  const { body: created } = await call('POST', '/api/missions', {
    token: tokens.alice,
    data: mission,
  })
  const path = `/api/missions/${created.id}`

  for (const data of [{ danger: 9 }, { codename: '' }, {}]) {
    const { status, body } = await call('PATCH', path, { token: tokens.alice, data })
    assert.equal(status, 400, JSON.stringify(data))
    assertError(body)
  }
  const missing = await call('PATCH', '/api/missions/999999', {
    token: tokens.alice,
    data: { danger: 2 },
  })
  assert.equal(missing.status, 404)
  assertError(missing.body)

  const still = await call('GET', path, { token: tokens.alice })
  assert.equal(still.body.danger, mission.danger, 'the mission is unchanged')
  await call('DELETE', path, { token: tokens.alice })
})
