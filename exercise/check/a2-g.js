// Assignment 2: checks of the API for G (CRUD, status codes, validation). Run by exercise/check/a2.bash, or by
// hand against your running server, from the root of your repo:
//   BASE_URL=http://localhost:3000 node --test exercise/check/a2-g.js
// Works with and without a login: when POST /api/login answers, it logs in as alice and sends the token.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
let headers = { 'Content-Type': 'application/json' }
let loggedIn = false

async function call(method, path, data) {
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

function assertMission(mission) {
  for (const key of ['id', 'codename', 'location', 'danger', 'briefing', 'agent_id']) {
    assert.ok(key in mission, `a mission has the key ${key}`)
  }
  assert.equal(typeof mission.danger, 'number', 'danger is a number in the JSON')
}

function assertError(body) {
  assert.equal(typeof body?.error, 'string', 'the body is JSON with an error message')
}

before(async () => {
  const login = await call('POST', '/api/login', {
    username: 'alice',
    password: 'alice-password',
  })
  if (login.status === 200 && login.body?.token) {
    headers = { ...headers, Authorization: `Bearer ${login.body.token}` }
    loggedIn = true
  }
})

const newMission = {
  codename: 'Test run',
  location: 'Helsinki',
  danger: 2,
  briefing: 'Made by the check',
  agent_id: 1,
}

test('GET /api/missions gives the missions as a JSON array', async () => {
  const { status, body } = await call('GET', '/api/missions')
  assert.equal(status, 200)
  assert.ok(Array.isArray(body) && body.length > 0, 'a non-empty JSON array')
  body.forEach(assertMission)
})

test('POST, GET, PUT and DELETE one mission', async () => {
  const created = await call('POST', '/api/missions', newMission)
  assert.equal(created.status, 201)
  assertMission(created.body)
  assert.equal(created.body.codename, newMission.codename)
  assert.equal(created.body.danger, newMission.danger)
  const path = `/api/missions/${created.body.id}`

  const read = await call('GET', path)
  assert.equal(read.status, 200)
  assert.deepEqual(read.body, created.body)

  const updated = await call('PUT', path, { ...newMission, codename: 'Updated', danger: 5 })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.codename, 'Updated')
  assert.equal(updated.body.danger, 5)

  const deleted = await call('DELETE', path)
  assert.equal(deleted.status, 200)
  assert.equal(typeof deleted.body?.message, 'string', 'DELETE answers { "message": "..." }')

  const gone = await call('GET', path)
  assert.equal(gone.status, 404)
  assertError(gone.body)
})

test('location and briefing may be left out, and are then empty', async () => {
  const { status, body } = await call('POST', '/api/missions', {
    codename: 'Short',
    danger: 1,
    agent_id: 1,
  })
  assert.equal(status, 201)
  assert.equal(body.location, '')
  assert.equal(body.briefing, '')
  await call('DELETE', `/api/missions/${body.id}`)
})

test('a mission that does not exist gives 404 on GET, PUT and DELETE', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const { status, body } = await call(method, '/api/missions/999999', newMission)
    assert.equal(status, 404, method)
    assertError(body)
  }
})

test('an id that is not a whole number gives 400', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const { status, body } = await call(method, '/api/missions/abc', newMission)
    assert.equal(status, 400, method)
    assertError(body)
  }
})

test('POST without a codename, or with an empty one, gives 400', async () => {
  for (const codename of [undefined, '']) {
    const { status, body } = await call('POST', '/api/missions', { ...newMission, codename })
    assert.equal(status, 400, `codename ${JSON.stringify(codename)}`)
    assertError(body)
  }
})

test('POST with a danger that is not a whole number from 1 to 5 gives 400', async () => {
  for (const danger of [0, 6, 2.5, 'high', undefined]) {
    const { status, body } = await call('POST', '/api/missions', { ...newMission, danger })
    assert.equal(status, 400, `danger ${JSON.stringify(danger)}`)
    assertError(body)
  }
})

test('PUT with an empty codename or a bad danger gives 400', async () => {
  const { body: missions } = await call('GET', '/api/missions')
  const path = `/api/missions/${missions[0].id}`
  for (const data of [
    { ...newMission, codename: '' },
    { ...newMission, danger: 9 },
  ]) {
    const { status, body } = await call('PUT', path, data)
    assert.equal(status, 400, JSON.stringify(data))
    assertError(body)
  }
})

test('POST and PUT with an agent_id that does not exist give 400', async (t) => {
  if (loggedIn) {
    // With a login the agent comes from the token and agent_id in the body is not used (VG)
    t.skip('the API has a login, so the agent comes from the token')
    return
  }
  const created = await call('POST', '/api/missions', { ...newMission, agent_id: 99 })
  assert.equal(created.status, 400, 'POST')
  assertError(created.body)
  const { body: missions } = await call('GET', '/api/missions')
  const updated = await call('PUT', `/api/missions/${missions[0].id}`, {
    ...newMission,
    agent_id: 99,
  })
  assert.equal(updated.status, 400, 'PUT')
  assertError(updated.body)
})
