import express from "express";
import {getFilms, getFilmById, getDirectors, getFilmsByDirector, searchFilms} from "../3-30/film.js";

const router = express.Router();

function toId(value) {
    value = parseInt(value);
    if (isNaN(value)) return undefined;
    return value;
}

router.get("/films", async (req, resp) => {
    const query = req.query["search"];
    if (query) return resp.json(await searchFilms(query));

    resp.json(await getFilms());
});

router.get("/films/:id", async (req, resp) => {
    const id = toId(req.params.id);
    if (id === undefined) return resp.status(400).json({error: "The id must be a whole number"});

    const film = await getFilmById(id);
    if (!film) return resp.status(404).json({error: `Film ${id} not found`});

    resp.json(film);
});

router.get("/directors", async (req, resp) => {
    resp.json(await getDirectors());
});

router.get("/directors/:id/films", async (req, resp) => {
    const id = toId(req.params["id"]);
    if (id === undefined) return resp.status(400).json({error: "The id must be a whole number"});

    const dir = await getDirectors();
    if (!dir.find(x => x.id === id)) return resp.status(404).json({error: `Director ${id} not found`});

    resp.json(await getFilmsByDirector(id));
});

export default router;