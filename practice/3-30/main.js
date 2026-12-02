import pool from "./database.js";
import { addFilm, getDirectors, getFilmById, getFilms, searchFilms } from "./film.js";

const films = await getFilms();
console.log(films[0]);

const film = await getFilmById(1);
console.log(film);

const directors = await getDirectors();
console.log(directors);

const filmsWhere = await searchFilms("the");
console.log(filmsWhere);

const id = await addFilm({title: "Barbie", year: 2023, rating: 6.8, director_id: 2});
console.log("Added film " + id);
await pool.end();