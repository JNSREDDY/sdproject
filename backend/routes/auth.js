import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "../db.js";

const router = express.Router();
const SECRET = process.env.JWT_SECRET || "library_secret_key";

// ── Middleware: verify JWT ─────────────────────────────────────────────────
export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  try {
    req.user = jwt.verify(authHeader.split(" ")[1], SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }
  next();
};


// ── ADMIN SIGNUP (/api/auth/signup) ───────────────────────────────────────
router.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ message: "All fields required" });

    const [existing] = await db.execute(
      "SELECT id FROM admin WHERE username = ?", [username]
    );
    if (existing.length > 0)
      return res.status(400).json({ message: "Username already exists" });

    const hashed = await bcrypt.hash(password, 10);
    await db.execute(
      "INSERT INTO admin (username, password) VALUES (?, ?)",
      [username, hashed]
    );

    return res.status(201).json({ message: "Admin Registered Successfully" });
  } catch (err) {
    console.log("Signup Error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});


// ── LOGIN (/api/auth/login) ────────────────────────────────────────────────
// Body: { username, password, role }  — role: "admin" | "user"
router.post("/login", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!role)
      return res.status(400).json({ message: "Please select Admin or User" });

    // Query the correct table
    const table = role === "admin" ? "admin" : "users";
    const [rows] = await db.execute(
      `SELECT * FROM ${table} WHERE username = ?`, [username]
    );

    if (rows.length === 0)
      return res.status(400).json({ message: "Invalid Username" });

    const valid = await bcrypt.compare(password, rows[0].password);
    if (!valid)
      return res.status(400).json({ message: "Invalid Password" });

    const token = jwt.sign(
      { id: rows[0].id, username: rows[0].username, role },
      SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login Success",
      token,
      role,
      username: rows[0].username,
    });
  } catch (err) {
    console.log("Login Error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});


// ── ADMIN: Create a user (/api/auth/create-user) ──────────────────────────
router.post("/create-user", verifyToken, adminOnly, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ message: "All fields required" });

    const [existing] = await db.execute(
      "SELECT id FROM users WHERE username = ?", [username]
    );
    if (existing.length > 0)
      return res.status(400).json({ message: "Username already exists" });

    const hashed = await bcrypt.hash(password, 10);
    await db.execute(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username, hashed]
    );

    return res.status(201).json({ message: "User Created Successfully" });
  } catch (err) {
    console.log("Create User Error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});


// ── ADMIN: Library users count (/api/auth/users/count) ────────────────────
router.get("/users/count", verifyToken, adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT COUNT(*) AS count FROM users");
    return res.json({ count: rows[0].count ?? 0 });
  } catch (err) {
    console.log("Users count error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});

// ── ADMIN: Get all users (/api/auth/users) ────────────────────────────────
router.get("/users", verifyToken, adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, username, created_at FROM users ORDER BY created_at DESC"
    );
    return res.json(rows);
  } catch (err) {
    console.log("Get Users Error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});

// ── ADMIN: Delete user (/api/auth/users/:id) ───────────────────────────────
router.delete("/users/:id", verifyToken, adminOnly, async (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  try {
    const [active] = await db.query(
      `SELECT COUNT(*) AS c FROM issued_books
       WHERE CAST(person_id AS CHAR) = CAST(? AS CHAR) AND status = 'ISSUED'`,
      [userId]
    );
    if (active[0].c > 0) {
      return res.status(400).json({
        message: "Cannot delete user: they still have books issued. Return books first.",
      });
    }

    await db.query("DELETE FROM reservations WHERE user_id = ?", [userId]);
    await db.query(
      `DELETE FROM issued_books WHERE CAST(person_id AS CHAR) = CAST(? AS CHAR)`,
      [userId]
    );

    const [result] = await db.query("DELETE FROM users WHERE id = ?", [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.log("Delete User Error:", err);
    return res.status(500).json({ message: "Server Error" });
  }
});

export default router;