import mysql from "mysql2/promise";

const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "janga@2411",
    database: "library_db"
});

const [users] = await db.query("SELECT id, username FROM users");
const [issued] = await db.query("SELECT id, book_id, person_id, person_name, status FROM issued_books");
const [reservations] = await db.query("SELECT id, book_id, user_id, status FROM reservations");
const [describe] = await db.query("DESCRIBE issued_books");

const out = {
    users,
    issued_books: issued,
    reservations,
    issued_books_schema: describe.map(c => ({ Field: c.Field, Type: c.Type }))
};

process.stdout.write(JSON.stringify(out, null, 2));
await db.end();
