const { requireRole } = require("./auth");

// Only a logged-in customer may continue (req.user = customer phone)
module.exports = requireRole("customer");
