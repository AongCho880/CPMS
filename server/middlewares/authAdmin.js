const { requireRole } = require("./auth");

// Only a logged-in admin may continue
module.exports = requireRole("admin");
