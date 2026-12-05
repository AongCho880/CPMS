const { requireRole } = require("./auth");

// Only a logged-in shop may continue (req.user = shop phone)
module.exports = requireRole("shop");
