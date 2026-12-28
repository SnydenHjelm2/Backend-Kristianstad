import express from 'express'
import {
  addFilm,
  getFilms,
  getFilmById,
  getDirectors,
  getFilmsByDirector,
  searchFilms,
  updateFilm,
  deleteFilm,
  getDirector,
  patchFilm,
} from './film.js'
import { validateFilm, validateFilmPatch } from './validate.js'

const router = express.Router()

async function filmError(film) {
  const error = validateFilm(film)
  if (error) return error

  if (!(await getDirector(film.director_id))) return `Director ${film.director_id} not found`

  return undefined
}

function toId(value) {
  value = parseInt(value)
  if (isNaN(value)) return undefined
  return value
}

router.get('/films', async (req, resp) => {
  const query = req.query['search']
  if (query) return resp.json(await searchFilms(query))

  resp.json(await getFilms())
})

router.post('/films', async (req, resp) => {
  const error = await filmError(req.body)
  if (error) return resp.status(400).json({ error })
  const id = await addFilm(req.body)
  resp.location(`/api/films/${id}`)
  resp.status(201).json(await getFilmById(id))
})

router.get('/films/:id', async (req, resp) => {
  const id = toId(req.params.id)
  if (id === undefined) return resp.status(400).json({ error: 'The id must be a whole number' })

  const film = await getFilmById(id)
  if (!film) return resp.status(404).json({ error: `Film ${id} not found` })

  resp.json(film)
})

router.put('/films/:id', async (req, resp) => {
  const id = toId(req.params.id)
  if (id === undefined) return resp.status(400).json({ error: 'The id must be whole number' })

  const error = await filmError(req.body)
  if (error) return resp.status(400).json({ error })

  const found = await updateFilm(id, req.body)
  if (found === 0) return resp.status(404).json({ error: `Film ${id} not found` })

  resp.json(await getFilmById(id))
})

router.patch('/films/:id', async (req, resp) => {
  const id = toId(req.params.id)
  if (id === undefined) return resp.status(400).json({ error: 'The id must be whole number' })

  const error = validateFilmPatch(req.body)
  if (error) return resp.status(400).json({ error })

  if (req.body.director_id !== undefined) {
    if (!(await getDirector(req.body.director_id)))
      return resp.status(400).json({ error: `Director ${req.body.director_id} not found` })
  }

  const affectedRows = await patchFilm(id, req.body)
  if (affectedRows === 0) return resp.status(404).json({ error: `Film ${id} not found` })

  resp.location(`/api/films/${id}`)
  resp.json(await getFilmById(id))
})

router.delete('/films/:id', async (req, resp) => {
  const id = toId(req.params.id)
  if (id === undefined) return resp.status(400).json({ error: 'The id must be whole number' })

  const deleted = await deleteFilm(id)
  if (deleted === 0) return resp.status(404).json({ error: `Film ${id} not found` })

  resp.json({ message: `Film ${id} deleted` })
})

router.get('/directors', async (req, resp) => {
  resp.json(await getDirectors())
})

router.get('/directors/:id/films', async (req, resp) => {
  const id = toId(req.params['id'])
  if (id === undefined) return resp.status(400).json({ error: 'The id must be a whole number' })

  const dir = await getDirectors()
  if (!dir.find((x) => x.id === id))
    return resp.status(404).json({ error: `Director ${id} not found` })

  resp.json(await getFilmsByDirector(id))
})

export default router
