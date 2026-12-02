import { BaseCommand } from "@dbwebb/tui";
import {getFilms, getFilmById, searchFilms, addFilm} from "../../3-30/film.js";

function toId(value) {
    value = parseInt(value);
    if (isNaN(value)) return undefined;
    return value;
}

export class FilmCommands extends BaseCommand {
    static descriptions = {
        list: "list : All films, with their director",
        show: "show <id> : One film, by its ID",
        search: "search <text> : Film whose title contains <text>",
        add: "add ... : Add a film: <title> <year> <rating> <director_id>"
    }

    async list() {
        const films = await getFilms();
        let output = "";
        for (let film of films) {
            output += `${film.id} ${film.year} ${film.rating} ${film.title} (${film.director})`;
            if (film.id !== films[films.length - 1].id) output += "\n";
        }
        return output;
    }

    async show(value) {
        const id = toId(value);
        if (id === undefined) return this.fail("Usage: film show <id>, where id is a whole number");

        const film = await getFilmById(id);
        if (!film) return this.fail(`Film ${id} not found`);

        return `${film.id}  ${film.title}, ${film.year}, rating ${film.rating}, director ${film.director_id}`;
    }

    async search(text) {
        if (typeof text !== "string") return this.fail("Usage: <text> must be a string");
        const films = await searchFilms(text);
        if (films.length === 0) return this.warn("No films found matching " + text);
        let output = "";
        for (let film of films) {
            output += `${film.id}  ${film.title}, ${film.year}, rating ${film.rating}, director ${film.director_id}`;
            if (film.id !== films[films.length - 1].id) output += "\n";
        }
        return output;
    }

    async add (title, year, rating, directorId) {
        if (!title) return this.fail("Usage: title must be set");

        rating = parseFloat(rating);
        year = parseInt(year);

        directorId = parseInt(directorId);
        if (isNaN(directorId)) return this.fail("Usage: directorId must be whole number");

        let id = await addFilm({title: title, year: year, rating: rating, director_id: directorId});

        return `Added film ${id}: ${title}`;
    }
}