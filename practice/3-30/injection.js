import pool from './database.js'

const id = process.argv[2] ?? '1'

// Wrong: the value becomes part of the SQL
const [unsafe] = await pool.query(`SELECT id, title FROM film WHERE id = ${id}`)
console.log('Pasted into the SQL:', unsafe)

// Right: the value goes through a placeholder
const [safe] = await pool.query('SELECT id, title FROM film WHERE id = ?', [id])
console.log('With a placeholder:', safe)

await pool.end()
