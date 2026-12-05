const router = require("express").Router();
const bcrypt = require("bcrypt");
const pool = require("../db");

const jwtGenerator = require("../utils/jwtGenerator");
const authAdmin = require("../middlewares/authAdmin");
require("dotenv").config();

// --- One-time setup: create the admin account ---
// Only works while no admin exists. Afterwards it is refused, so nobody can
// replace the admin (the old version wiped the admin table on every call).
router.post("/admin-register", async (req, res) => {
  const { email, password } = req.body;

  if (![email, password].every(Boolean)) {
    return res.status(400).json({ message: "Please enter all the required fields." });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  try {
    const existing = await pool.query("SELECT 1 FROM admin LIMIT 1");
    if (existing.rows.length > 0) {
      return res.status(403).json({ message: "An admin account already exists. Please log in." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = await pool.query(
      "INSERT INTO admin (email, password) VALUES ($1, $2) RETURNING email",
      [email, hashedPassword]
    );

    const token = jwtGenerator(newAdmin.rows[0].email, "admin");
    return res.json({ message: "Register Successful", token });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

// --- Admin login ---
router.post("/admin-login", async (req, res) => {
  const { email, password } = req.body;

  if (![email, password].every(Boolean)) {
    return res.status(400).json({ message: "Please enter all the required fields." });
  }

  try {
    const admin = await pool.query("SELECT * FROM admin WHERE email = $1", [email]);
    // Same message for unknown email and wrong password, so emails can't be probed
    const valid = admin.rows.length > 0 && (await bcrypt.compare(password, admin.rows[0].password));
    if (!valid) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }

    const token = jwtGenerator(admin.rows[0].email, "admin");
    return res.json({ token });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// --- Used by the admin app on load to restore the session (expects `true`) ---
router.get("/check-auth", authAdmin, (req, res) => {
  res.json(true);
});

// --- Logged-in admin's email ---
router.get("/admin-dashboard", authAdmin, (req, res) => {
  return res.json({ email: req.user });
});

module.exports = router;
