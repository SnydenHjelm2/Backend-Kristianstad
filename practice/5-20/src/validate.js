export function validateFilm(film) {
  if (typeof film !== 'object' || film === null) return 'The body must be a JSON object'

  if (!film.title || film.title.trim() === '') return 'title is required'

  if (typeof film.year !== 'number' || film.year % 1 !== 0) return 'year must be a whole number'

  if (film.rating) {
    if (typeof film.rating !== 'number') return 'rating must be a number'
  }

  if (typeof film.director_id !== 'number' || film.director_id % 1 !== 0)
    return 'director_id must be a whole number'
}

export function validateFilmPatch(film) {
  if (typeof film !== 'object' || film === null) return 'The body must be a JSON object'

  if (
    !Object.hasOwn(film, 'title') &&
    !Object.hasOwn(film, 'year') &&
    !Object.hasOwn(film, 'rating') &&
    !Object.hasOwn(film, 'director_id')
  )
    return 'Nothing to change: give title, year, rating or director_id'

  if (Object.hasOwn(film, 'title')) {
    if (!film.title || film.title.trim() === '') return 'title must not be empty'
  }

  if (Object.hasOwn(film, 'year')) {
    if (typeof film.year !== 'number' || film.year % 1 !== 0) return 'year must be a whole number'
  }

  if (Object.hasOwn(film, 'director_id')) {
    if (typeof film.director_id !== 'number' || film.director_id % 1 !== 0)
      return 'director_id must be a whole number'
  }
}
