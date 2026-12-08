import mysql2 from "mysql2/promise";

const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    decimalNumbers: true
})

export default pool;