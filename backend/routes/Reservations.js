import express from "express";
import { db } from "../db.js";
import { verifyToken, adminOnly } from "./auth.js";

const router = express.Router();

// ── USER: Reserve a book ───────────────────────────────────────────────────
router.post("/reserve", verifyToken, async (req, res) => {
  const { bookId } = req.body;
  const userId = req.user.id;

  try {
    const [existing] = await db.execute(
      "SELECT id FROM reservations WHERE book_id = ? AND user_id = ? AND status = 'reserved'",
      [bookId, userId]
    );
    if (existing.length > 0)
      return res.status(400).json({ message: "You already reserved this book" });

    await db.execute(
      "INSERT INTO reservations (book_id, user_id, status, reserved_at) VALUES (?, ?, 'reserved', NOW())",
      [bookId, userId]
    );

    return res.status(200).json({ message: "Book reserved successfully" });
  } catch (err) {
    console.log("RESERVE ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// ── USER: My reservations ──────────────────────────────────────────────────
router.get("/my", verifyToken, async (req, res) => {
  const userId = req.user.id;
  console.log("[reservations/my] userId from token:", userId);
  try {
    // Log all reservations to compare
    const [allRes] = await db.query(`SELECT id, user_id, status FROM reservations`);
    console.log("[reservations/my] All reservations:", allRes);

    const [rows] = await db.query(`
      SELECT
        r.id          AS reservationId,
        r.status,
        r.reserved_at,
        b.book_name,
        b.author
      FROM reservations r
      JOIN books b ON r.book_id = b.id
      WHERE r.user_id = ?
      ORDER BY r.reserved_at DESC
    `, [userId]);
    console.log("[reservations/my] matched rows:", rows);
    res.json(rows);
  } catch (err) {
    console.log("MY-RESERVATIONS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ── ADMIN: Reserved count ──────────────────────────────────────────────────
router.get("/count", verifyToken, adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT COUNT(*) AS count FROM reservations WHERE status = 'reserved'"
    );
    res.json({ count: rows[0].count });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ── ADMIN: All reserved books ──────────────────────────────────────────────
router.get("/all", verifyToken, adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        r.id          AS reservationId,
        r.reserved_at,
        b.id          AS bookId,
        b.book_name,
        b.author,
        u.username    AS reservedBy
      FROM reservations r
      JOIN books b ON r.book_id = b.id
      JOIN users u ON r.user_id = u.id
      WHERE r.status = 'reserved'
      ORDER BY r.reserved_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ── ADMIN: Issue a reserved book ──────────────────────────────────────────
// This now:
// 1. Marks reservation as 'issued'
// 2. Inserts into issued_books table (so it appears in Return Book)
// 3. Decreases book quantity
router.put("/issue/:reservationId", verifyToken, adminOnly, async (req, res) => {
  const { reservationId } = req.params;

  try {
    // Get reservation record
    const [rows] = await db.execute(
      `SELECT r.*, u.username 
       FROM reservations r 
       JOIN users u ON r.user_id = u.id
       WHERE r.id = ? AND r.status = 'reserved'`,
      [reservationId]
    );

    if (rows.length === 0)
      return res.status(404).json({ message: "Reservation not found or already issued" });

    const reservation = rows[0];
    const today = new Date().toISOString().split("T")[0];

    // 1. Mark reservation as issued
    await db.execute(
      "UPDATE reservations SET status = 'issued', issued_at = NOW() WHERE id = ?",
      [reservationId]
    );

    // 2. Insert into issued_books so it shows in Return Book
    //    person_name and person_id = the username of the user who reserved
    await db.execute(
      `INSERT INTO issued_books (book_id, person_name, person_id, issue_date, status)
       VALUES (?, ?, ?, ?, 'ISSUED')`,
      [reservation.book_id, reservation.username, reservation.user_id, today]
    );

    // 3. Decrease book quantity
    await db.execute(
      "UPDATE books SET quantity = quantity - 1 WHERE id = ? AND quantity > 0",
      [reservation.book_id]
    );

    return res.status(200).json({ message: "Book issued successfully" });

  } catch (err) {
    console.log("ISSUE RESERVED ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;