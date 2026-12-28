CREATE DATABASE IF NOT EXISTS film;
DROP TABLE IF EXISTS film;
DROP TABLE IF EXISTS director;

CREATE TABLE director (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  country VARCHAR(40)
);

INSERT INTO director (name, country) VALUES
  ('Hayao Miyazaki', 'Japan'),
  ('Greta Gerwig', 'USA'),
  ('Ingmar Bergman', 'Sweden');

  CREATE TABLE film (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(80) NOT NULL,
  year INT,
  rating DECIMAL(3, 1),
  director_id INT NOT NULL,
  FOREIGN KEY (director_id) REFERENCES director (id)
);

INSERT INTO film (title, year, rating, director_id) VALUES
  ('Spirited Away', 2001, 8.6, 1),
  ('My Neighbor Totoro', 1988, 8.1, 1),
  ('Lady Bird', 2017, 7.4, 2),
  ('Little Women', 2019, 7.8, 2),
  ('The Seventh Seal', 1957, 8.1, 3),
  ('Wild Strawberries', 1957, 8.1, 3);