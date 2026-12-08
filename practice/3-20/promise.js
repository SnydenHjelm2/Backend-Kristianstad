import { readFile } from 'node:fs/promises'

const path = new URL('films.json', import.meta.url)

console.log('1. Start reading')

readFile(path, 'utf8')
  .then((text) => JSON.parse(text))
  .then((films) => console.log(`3. Read ${films.length} films`))
  .catch((err) => console.error('Could not read the file:', err.message))

console.log('2. The program goes on')
