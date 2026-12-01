import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getFilms, getFilm } from './film.js'

test('getFilms gives all six films', async () => {
  const films = await getFilms()
  assert.equal(films.length, 6)
})

test('getFilm gives the film with the id', async () => {
  const film = await getFilm(1)
  assert.equal(film.title, 'Spirited Away')
})

test("find film that does not exist", async () => {
    const film = await getFilm(42);
    assert.equal(film, undefined);
})