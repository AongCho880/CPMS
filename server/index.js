const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Refuse to start with a missing or guessable JWT secret: anyone who knows it can forge logins
const WEAK_SECRETS = ["", "secret", "replace-with-a-long-random-secret"];
if (!process.env.jwtSecret || WEAK_SECRETS.includes(process.env.jwtSecret) || process.env.jwtSecret.length < 16) {
  console.error(
    "jwtSecret in server/.env is missing or too weak (min 16 chars).\n" +
    "Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  );
  process.exit(1);
}

const app = express();

// Allowed front-end origins (comma-separated); defaults to the two local dev apps
const origins = (process.env.CORS_ORIGINS || "http://localhost:3000,http://localhost:3001").split(",");
app.use(cors({ origin: origins }));

// Photos are sent as base64 data URLs, so allow larger bodies
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Routes
app.use("/admin", require("./routes/adminAuth"));
app.use("/auth", require("./routes/jwtAuth"));
app.use("/auth", require("./routes/shopDash"));
app.use("/auth", require("./routes/custDash"));
app.use("/products", require("./routes/getProducts"));
app.use("/shop", require("./routes/custReq"));
app.use("/location", require("./routes/locationReq"));
app.use("/adminreport", require("./routes/getReport"));

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
