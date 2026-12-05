const jwt = require("jsonwebtoken");
require("dotenv").config();

/**
 * Builds a middleware that accepts a JWT (sent in the `token` header) only if
 * its role is one of `roles`. On success it sets:
 *   req.user = the account identifier (admin email, shop phone or customer phone)
 *   req.role = "admin" | "shop" | "customer"
 */
function requireRole(...roles) {
  return (req, res, next) => {
    const token = req.header("token");
    if (!token) {
      return res.status(401).json({ message: "Access denied. Please log in." });
    }
    try {
      const payload = jwt.verify(token, process.env.jwtSecret);
      if (!roles.includes(payload.role)) {
        return res.status(403).json({ message: "You do not have permission to do this." });
      }
      req.user = payload.user;
      req.role = payload.role;
      next();
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token. Please log in again." });
    }
  };
}

module.exports = { requireRole };
