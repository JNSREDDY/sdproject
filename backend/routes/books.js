import express from "express";
import { db } from "../db.js";
import { verifyToken, adminOnly } from "./auth.js";

const router = express.Router();

// MY ISSUED BOOKS — books currently held by the logged-in user
router.get("/my-issued", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    console.log("[my-issued] userId from token:", userId);

    // Also log all issued_books person_ids to compare
    const [allIssued] = await db.query(`SELECT id, person_id, person_name, status FROM issued_books WHERE status='ISSUED'`);
    console.log("[my-issued] All active issued_books:", allIssued);

    const [rows] = await db.query(`
      SELECT
        ib.id,
        b.book_name,
        b.author,
        ib.issue_date,
        ib.status
      FROM issued_books ib
      JOIN books b ON ib.book_id = b.id
      WHERE CAST(ib.person_id AS CHAR) = CAST(? AS CHAR)
        AND ib.status = 'ISSUED'
      ORDER BY ib.issue_date DESC
    `, [userId]);
    console.log("[my-issued] matched rows:", rows);
    res.json(rows);
  } catch (err) {
    console.log("MY-ISSUED ERROR:", err);
    res.status(500).json({ message: "Error fetching your books" });
  }
});

// ADD BOOK
router.post("/add", async (req, res) => {
  try {
    console.log("Request Body:", req.body);

    const { book_name, author, quantity } = req.body;

    if (!book_name || !author || !quantity) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const sql =
      "INSERT INTO books (book_name, author, quantity) VALUES (?, ?, ?)";

    await db.execute(sql, [
      book_name,
      author,
      Number(quantity),
    ]);

    return res.status(201).json({
      message: "Book Added Successfully",
    });

  } catch (err) {
    console.log("DATABASE ERROR:", err);
    return res.status(500).json({
      message: "Database error",
      error: err.message,
    });
  }
});




// GET COUNTS
// GET COUNTS
router.get("/counts", async (req, res) => {
  try {
    // Total Books (sum of quantities)
    const [totalResult] = await db.query(
      "SELECT SUM(quantity) AS total FROM books"
    );

    // Currently Issued Books
    const [issuedResult] = await db.query(
      "SELECT COUNT(*) AS issued FROM issued_books WHERE status = 'ISSUED'"
    );

    // Returned Books
    const [returnedResult] = await db.query(
      "SELECT COUNT(*) AS returned FROM issued_books WHERE status = 'RETURNED'"
    );

    res.json({
      total: totalResult[0].total || 0,
      issued: issuedResult[0].issued || 0,
      returned: returnedResult[0].returned || 0,
    });

  } catch (err) {
    console.log("COUNT ERROR:", err);
    res.status(500).json({ message: "Error fetching counts" });
  }
});




// GET ALL BOOKS
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM books"
    );

    res.json(rows);

  } catch (err) {
    console.log(err);
    res.status(500).send("Error fetching books");
  }
});


// ISSUE BOOK
// ISSUE BOOK
router.post("/issue", async (req, res) => {
  const { book_id, person_name, person_id, issue_date } = req.body;

  try {
    // Check book exists
    const [book] = await db.query(
      "SELECT * FROM books WHERE id = ?",
      [book_id]
    );

    if (book.length === 0) {
      return res.status(404).json("Book not found");
    }

    // Check quantity
    if (book[0].quantity <= 0) {
      return res.status(400).json("Book out of stock");
    }

    // Insert into issued_books
    await db.query(
      `INSERT INTO issued_books 
       (book_id, person_name, person_id, issue_date, status)
       VALUES (?, ?, ?, ?, 'ISSUED')`,
      [book_id, person_name, person_id, issue_date]
    );

    // Decrease quantity
    await db.query(
      "UPDATE books SET quantity = quantity - 1 WHERE id = ?",
      [book_id]
    );

    return res.status(200).json({
      message: "Book Issued Successfully"
    });

  } catch (err) {
    console.log("ISSUE ERROR:", err);
    return res.status(500).json("Issue failed");
  }
});



// Get all issued books (only active ones)
router.get("/issued", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        issued_books.id,
        books.book_name,
        books.author,
        issued_books.person_name,
        issued_books.person_id,
        issued_books.issue_date
      FROM issued_books
      JOIN books ON issued_books.book_id = books.id
      WHERE issued_books.status = 'ISSUED'
    `);

    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json("Error fetching issued books");
  }
});




// RETURN BOOK
router.put("/return/:id", async (req, res) => {
  const id = req.params.id;

  try {
    // Get issued record only if status is ISSUED
    const [issued] = await db.query(
      "SELECT * FROM issued_books WHERE id = ? AND status = 'ISSUED'",
      [id]
    );

    if (issued.length === 0) {
      return res.status(404).json("Issued record not found or already returned");
    }

    const bookId = issued[0].book_id;

    // Increase book quantity
    await db.query(
      "UPDATE books SET quantity = quantity + 1 WHERE id = ?",
      [bookId]
    );

    // Update issued_books status
    await db.query(
      `UPDATE issued_books 
       SET status = 'RETURNED', return_date = CURDATE() 
       WHERE id = ?`,
      [id]
    );

    return res.status(200).json({
      message: "Book Returned Successfully"
    });

  } catch (err) {
    console.log("RETURN ERROR:", err);
    return res.status(500).json("Return failed");
  }
});

// DELETE BOOK (admin) — blocked if any copy is still issued
router.delete("/:id", verifyToken, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: "Invalid book id" });
  }

  try {
    const [active] = await db.query(
      "SELECT COUNT(*) AS c FROM issued_books WHERE book_id = ? AND status = 'ISSUED'",
      [id]
    );
    if (active[0].c > 0) {
      return res.status(400).json({
        message: "Cannot delete: return all issued copies of this book first.",
      });
    }

    await db.query("DELETE FROM reservations WHERE book_id = ?", [id]);
    await db.query("DELETE FROM issued_books WHERE book_id = ?", [id]);

    const [result] = await db.query("DELETE FROM books WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Book not found" });
    }

    return res.json({ message: "Book deleted successfully" });
  } catch (err) {
    console.log("DELETE BOOK ERROR:", err);
    return res.status(500).json({ message: "Failed to delete book" });
  }
});

export default router;
