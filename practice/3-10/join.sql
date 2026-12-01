SELECT film.title, film.year, director.name AS director
FROM film
JOIN director ON film.director_id = director.id
ORDER BY film.year, film.title;