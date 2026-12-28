import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { validateFilm, validateFilmPatch } from './validate.js'

const film = { title: 'Persona', year: 1966, rating: 8.1, director_id: 3 }

describe('validateFilm', () => {
  test('a film with every field is fine', () => {
    assert.equal(validateFilm(film), undefined)
  })

  test('rating may be left out', () => {
    assert.equal(validateFilm({ title: 'Persona', year: 1966, director_id: 3 }), undefined)
  })

  test('no body at all', () => {
    assert.equal(validateFilm(undefined), 'The body must be a JSON object')
  })

  test('title is missing, or empty', () => {
    assert.equal(validateFilm({ ...film, title: undefined }), 'title is required')
    assert.equal(validateFilm({ ...film, title: '  ' }), 'title is required')
  })

  test('year is not a whole number', () => {
    assert.equal(validateFilm({ ...film, year: '1966' }), 'year must be a whole number')
    assert.equal(validateFilm({ ...film, year: 1966.5 }), 'year must be a whole number')
  })

  test('rating is not a number', () => {
    assert.equal(validateFilm({ ...film, rating: 'good' }), 'rating must be a number')
  })

  test('director_id is missing', () => {
    assert.equal(
      validateFilm({ ...film, director_id: undefined }),
      'director_id must be a whole number'
    )
  })
})

describe('validateFilmPatch', () => {
  test('one field is enough', () => {
    assert.equal(validateFilmPatch({ rating: 8.7 }), undefined)
  })

  test('no field to change', () => {
    const error = 'Nothing to change: give title, year, rating or director_id'
    assert.equal(validateFilmPatch({}), error)
    assert.equal(validateFilmPatch({ colour: 'red' }), error)
  })

  test('a field that is there is checked', () => {
    assert.equal(validateFilmPatch({ title: '' }), 'title must not be empty')
    assert.equal(validateFilmPatch({ year: 'old' }), 'year must be a whole number')
    assert.equal(validateFilmPatch({ director_id: 1.5 }), 'director_id must be a whole number')
  })
})
