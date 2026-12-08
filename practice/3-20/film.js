import { readFile } from 'node:fs/promises'

const path = new URL('films.json', import.meta.url)

/**
 * All the films, read from films.json.
 * @returns {Promise<object[]>}
 */
export async function getFilms() {
  const text = await readFile(path, 'utf8')
  return JSON.parse(text)
}

/**
 * The film with the id, or undefined if there is none.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
export async function getFilm(id) {
  const films = await getFilms()
  return films.find((film) => film.id === id)
}
