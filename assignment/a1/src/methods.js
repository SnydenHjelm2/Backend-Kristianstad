import pool from './connection.js'

export const product = {
  async add(p) {
    const [result] = await pool.query(
      `
            INSERT INTO product (name, description, price, quantity, supplier_id)
            VALUES (?, ?, ?, ?, ?)
            `,
      [p.name, p.description, p.price, p.quantity, p.supplier_id]
    )

    return result.insertId
  },

  async byId(id) {
    const [rows] = await pool.query(
      `
            SELECT product.id, product.name, product.description, product.price,
            product.quantity, supplier.id AS supplier_id 
            FROM product 
            JOIN supplier ON product.supplier_id = supplier.id
            WHERE product.id = ?
            `,
      [id]
    )

    return rows[0]
  },

  async filter(supplier_id, max_quantity) {
    if (supplier_id && max_quantity) {
      const [rows] = await pool.query(
        `
                SELECT * FROM product WHERE supplier_id = ? AND quantity <= ?
            `,
        [supplier_id, max_quantity]
      )
      return rows
    } else if (supplier_id) {
      const [rows] = await pool.query(
        `
                SELECT * FROM product WHERE supplier_id = ?
            `,
        [supplier_id]
      )
      return rows
    } else if (max_quantity) {
      const [rows] = await pool.query(
        `
                SELECT * FROM PRODUCT WHERE quantity <= ?
            `,
        [max_quantity]
      )
      return rows
    }
  },

  async list() {
    const [rows] = await pool.query(`
            SELECT product.id, product.name, product.description, product.price,
            product.quantity, supplier.id
            AS supplier_id
            FROM product
            JOIN supplier ON product.supplier_id = supplier.id
            ORDER BY product.id
            `)

    return rows
  },

  async supplier(id) {
    const [rows] = await pool.query(`SELECT * FROM supplier WHERE id = ?`, [id])
    return rows[0]
  },
}

export const supplier = {
  async list() {
    const [rows] = await pool.query(`SELECT * FROM supplier`)
    return rows
  },
}

export const toWholeNumber = (value) => {
  value = Number(value)
  value = parseInt(value)
  if (isNaN(value) || value === 0) return null
  return value
}
