DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS supplier;

CREATE TABLE supplier(
    id int AUTO_INCREMENT PRIMARY KEY,
    name varchar(255),
    email varchar(100)
);

CREATE TABLE product(
    id int AUTO_INCREMENT PRIMARY KEY,
    name varchar(255),
    description varchar(255),
    price int,
    quantity int,
    supplier_id int,
    FOREIGN KEY (supplier_id) REFERENCES supplier(id)
);

INSERT INTO supplier(name, email) VALUES
("Jack & Jones", "jackjones@example.com"),
("Levi's", "levis@example.com");

INSERT INTO product(name, description, price, quantity, supplier_id) VALUES 
("Green T-Shirt", "Plain Green T-Shirt", 150, 22, 1),
("Light Blue Jeans", "Light Blue 501 Levi's Original Jeans", 1150, 102, 2),
("White Logo Hoodie", "White Hoodie with Levi's logo print", 550, 43, 2),
("Red / Blue Striped Sweatshirt", "Red and Blue striped knitted sweatshirt", 350, 8, 1),
("3 Pack Logo T-Shirt", "3-Pack of signature Levi's logo T-shirts", 500, 11, 2);