import pool from "./connection.js";

export const product = {
    async add(p) {
        const [result] = await pool.query(`
            INSERT INTO product (name, description, price, quantity, supplier_id)
            VALUES (?, ?, ?, ?, ?)
            `, [p.name, p.description, p.price, p.quantity, p.supplier_id]);

        return result.insertId;
    },

    async byId(id) {
        const [rows] = await pool.query(`
            SELECT product.id, product.name, product.description, product.price,
            product.quantity, supplier.name AS supplier 
            FROM product 
            JOIN supplier ON product.supplier_id = supplier.id
            WHERE product.id = ?
            `, [id]);

        return rows[0];
    },

    async list() {
        const [rows] = await pool.query(`
            SELECT product.id, product.name, product.description, product.price,
            product.quantity, supplier.name 
            AS supplier
            FROM product
            JOIN supplier ON product.supplier_id = supplier.id
            ORDER BY product.id
            `)
        
        return rows;
    },

    async supplier(id) {
        const [rows] = await pool.query(`SELECT * FROM supplier WHERE id = ?`, [id]);
        return rows[0];
    }
}

export const supplier = {
    async list() {
        const [rows] = await pool.query(`SELECT * FROM supplier`)
        return rows;
    }
}

export const toId = (value) => {
    value = parseInt(value)
    if (isNaN(value)) return undefined
    return value
}