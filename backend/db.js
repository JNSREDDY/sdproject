import mysql from "mysql2/promise";

export const db = await mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "janga@2411",
  database: "library_db"
});

console.log("MySQL Connected");
