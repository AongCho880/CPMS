const Pool = require("pg").Pool;
require("dotenv").config();

// Connection settings come from server/.env (see server/.env.example)
const pool = new Pool({
  user: process.env.DB_USER || "cpms_user",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "cpmsdb",
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT) || 5432,
});

module.exports = pool;
