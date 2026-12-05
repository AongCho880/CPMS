const router = require("express").Router();
const pool = require("../db");
const custAuth = require("../middlewares/custAuth");

// Columns a customer may see about a shop (no password hash, no ID card photos)
const PUBLIC_SHOP_COLUMNS = `s_id, s_name, s_phone, s_div, s_dist, s_subdist, s_union, s_word, s_road,
  s_location, s_photo, s_selfiephoto`;

// Loads the logged-in customer (identity comes from the token, not the request body)
async function currentCustomer(phone) {
  const result = await pool.query(
    "SELECT c_name, c_phone, c_frontnid, c_backnid, c_selfiephoto FROM customers WHERE c_phone = $1",
    [phone]
  );
  return result.rows[0];
}

// --- Get a product by id ---
router.get("/product/:id", async (req, res) => {
  try {
    const products = await pool.query("SELECT * FROM products WHERE p_id = $1", [req.params.id]);
    return res.json(products.rows[0]);
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ error: "Failed to fetch product" });
  }
});

// --- Customer looks up a shop by its ID ---
router.get("/:id", custAuth, async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) {
    return res.status(400).json({ error: "Shop ID must be a number" });
  }
  try {
    const shop = await pool.query(`SELECT ${PUBLIC_SHOP_COLUMNS} FROM shops WHERE s_id = $1`, [req.params.id]);
    return res.json(shop.rows[0]);
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ error: "Failed to fetch shop" });
  }
});

// --- Submit a report against a NON-registered shop ---
router.post("/submit-report-non-reg", custAuth, async (req, res) => {
  const {
    currentLocation, shopName, division, district, subDistrict, UC, Word, Road,
    shopPhoto, productName, productPhoto, s_report_description,
  } = req.body;

  if (![shopName, division, productName, s_report_description].every(Boolean)) {
    return res.status(400).send("Shop name, division, product and description are required");
  }

  try {
    const customer = await currentCustomer(req.user);
    if (!customer) return res.status(404).send("Customer not found");

    await pool.query(
      `INSERT INTO nonregreports (s_name, s_div, s_dist, s_subdist, s_union, s_word, s_road, s_location, s_photo,
         p_name, p_photo, c_name, c_phone, c_frontnid, c_backnid, c_selfiephoto, s_report_description, date_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW(), 'Unsolved')`,
      [
        shopName, division, district, subDistrict, UC, Word, Road, currentLocation, shopPhoto,
        productName, productPhoto,
        customer.c_name, customer.c_phone, customer.c_frontnid, customer.c_backnid, customer.c_selfiephoto,
        s_report_description,
      ]
    );
    res.status(200).send("Report submitted successfully");
  } catch (error) {
    console.error("Error submitting report:", error.message);
    res.status(500).send("Failed to submit report");
  }
});

// --- Submit a report against a REGISTERED shop ---
router.post("/submit-report", custAuth, async (req, res) => {
  const { s_id, s_report_description, p_name, p_photo } = req.body;

  if (![s_id, p_name, s_report_description].every(Boolean)) {
    return res.status(400).send("Shop, product and description are required");
  }

  try {
    const customer = await currentCustomer(req.user);
    if (!customer) return res.status(404).send("Customer not found");

    // Shop details come from the database, so a report can't misstate the shop's address
    const shopResult = await pool.query(
      `SELECT s_id, s_name, s_phone, s_div, s_dist, s_subdist, s_union, s_word, s_road, s_location, s_photo
       FROM shops WHERE s_id = $1`,
      [s_id]
    );
    const shop = shopResult.rows[0];
    if (!shop) return res.status(404).send("Shop not found");

    // Note: the old query also inserted s_frontnid / s_backnid, which the reports
    // table doesn't have, so every registered-shop report failed.
    await pool.query(
      `INSERT INTO reports (s_id, s_name, s_phone, s_div, s_dist, s_subdist, s_union, s_word, s_road, s_location,
         c_phone, c_name, c_frontnid, c_backnid, c_selfiephoto, s_report_description, date_time, p_name, p_photo, s_photo, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), $17, $18, $19, 'Unsolved')`,
      [
        shop.s_id, shop.s_name, shop.s_phone, shop.s_div, shop.s_dist, shop.s_subdist, shop.s_union, shop.s_word,
        shop.s_road, shop.s_location,
        customer.c_phone, customer.c_name, customer.c_frontnid, customer.c_backnid, customer.c_selfiephoto,
        s_report_description, p_name, p_photo, shop.s_photo,
      ]
    );
    res.status(200).send("Report submitted successfully");
  } catch (error) {
    console.error("Error submitting report:", error.message);
    res.status(500).send("Failed to submit report");
  }
});

module.exports = router;
