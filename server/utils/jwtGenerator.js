const jwt = require("jsonwebtoken");
require("dotenv").config();

/**
 * Signs a login token.
 * @param {string} user  account identifier (admin email, shop phone or customer phone)
 * @param {"admin"|"shop"|"customer"} role
 */
function tokenGenerator(user, role) {
  return jwt.sign({ user, role }, process.env.jwtSecret, { expiresIn: "7d" });
}

module.exports = tokenGenerator;
