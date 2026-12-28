export function validateFilm(film) {
    if (typeof film !== "object" || film === null) return "The body must be a JSON object";

    if (!film.title || film.title.trim() === "") return "title is required";

    if (typeof film.year !== "number" || film.year % 1 !== 0) return "year must be a whole number";

    if (film.rating) {
        if (typeof film.rating !== "number") return "rating must be a number";
    }

    if (typeof film.director_id !== "number" || film.director_id % 1 !== 0) return "director_id must be a whole number";
}