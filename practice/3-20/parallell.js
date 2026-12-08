import { setTimeout as sleep } from 'node:timers/promises'

/** Wait for ms milliseconds, then give the value, like a slow database. */
async function slow(value, ms) {
  await sleep(ms)
  return value
}

let start = Date.now()
const a = await slow('Spirited Away', 500)
const b = await slow('Lady Bird', 500)
console.log(`One at a time: ${a}, ${b} in ${Date.now() - start} ms`)

start = Date.now()
const [c, d] = await Promise.all([slow('Spirited Away', 500), slow('Lady Bird', 500)])
console.log(`All at once: ${c}, ${d} in ${Date.now() - start} ms`)
