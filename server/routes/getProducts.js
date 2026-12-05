const express = require("express");
const router = express.Router();
const pool = require("../db");
const authAdmin = require("../middlewares/authAdmin");
const shopAuth = require("../middlewares/shopAuth");

// Looks up the logged-in shop's id from its phone number (stored in the token)
async function currentShopId(phone) {
  const shop = await pool.query("SELECT s_id FROM shops WHERE s_phone = $1", [phone]);
  return shop.rows[0]?.s_id;
}

// ---------- Public: official price list ----------

router.get("/all-products", async (req, res) => {
  try {
    const products = await pool.query("SELECT * FROM products ORDER BY p_id");
    return res.json(products.rows);
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Products a shop does NOT sell yet (used by the shop's "Add Product" page)
router.get("/notAv-products/:s_id", async (req, res) => {
  try {
    const products = await pool.query(
      `SELECT p_id, p_name, image_data, r_price, w_price, p_category
       FROM products
       WHERE NOT EXISTS (
         SELECT 1 FROM available
         WHERE products.p_id = available.p_id AND available.s_id = $1)`,
      [req.params.s_id]
    );
    return res.json(products.rows);
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Products a shop sells (public, so customers can see them)
router.get("/shop-products/:s_id", async (req, res) => {
  try {
    const products = await pool.query(
      `SELECT p.p_id, p.p_name, p.image_data, p.r_price, p.w_price, p.p_category
       FROM products AS p
       INNER JOIN available AS a ON a.p_id = p.p_id
       WHERE a.s_id = $1`,
      [req.params.s_id]
    );
    return res.json(products.rows);
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Failed to fetch products for shop" });
  }
});

// ---------- Shop only: manage the logged-in shop's own product list ----------

router.post("/add-product", shopAuth, async (req, res) => {
  const { p_id } = req.body;
  try {
    const s_id = await currentShopId(req.user);
    if (!s_id) return res.status(404).json({ error: "Shop not found" });
    await pool.query(
      `INSERT INTO available (p_id, s_id)
       SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM available WHERE p_id = $1 AND s_id = $2)`,
      [p_id, s_id]
    );
    return res.status(201).send("Product added successfully");
  } catch (err) {
    console.error(err.message);
    return res.status(500).send("Failed to add product to database");
  }
});

router.delete("/remove-product", shopAuth, async (req, res) => {
  const { p_id } = req.body;
  try {
    const s_id = await currentShopId(req.user);
    if (!s_id) return res.status(404).json({ error: "Shop not found" });
    await pool.query("DELETE FROM available WHERE s_id = $1 AND p_id = $2", [s_id, p_id]);
    return res.status(200).send("Product removed successfully");
  } catch (err) {
    console.error(err.message);
    return res.status(500).send("Failed to remove product from the shop");
  }
});

// ---------- Admin only: manage the official price list ----------

router.post("/admin-add-product", authAdmin, async (req, res) => {
  const { p_name, r_price, w_price, p_category, image } = req.body;
  if (![p_name, p_category, image].every(Boolean)) {
    return res.status(400).json({ success: false, error: "Name, category and image are required" });
  }
  try {
    const newProduct = await pool.query(
      "INSERT INTO products (p_name, r_price, w_price, p_category, image_data) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [p_name, r_price, w_price, p_category, image]
    );
    res.status(201).json({ success: true, data: newProduct.rows[0] });
  } catch (error) {
    console.error("Error adding product:", error.message);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.put("/edit-product/:p_id", authAdmin, async (req, res) => {
  const { p_name, r_price, w_price, p_category } = req.body;
  try {
    await pool.query(
      `UPDATE products SET p_name = $1, r_price = $2, w_price = $3, p_category = $4 WHERE p_id = $5`,
      [p_name, r_price, w_price, p_category, req.params.p_id]
    );
    return res.status(200).send("Product updated successfully");
  } catch (err) {
    console.error(err.message);
    return res.status(500).send("Failed to update product");
  }
});

router.delete("/delete-product", authAdmin, async (req, res) => {
  const { p_id } = req.body;
  try {
    // Remove it from every shop's list too, so no orphan rows are left behind
    await pool.query("DELETE FROM available WHERE p_id = $1", [p_id]);
    await pool.query("DELETE FROM products WHERE p_id = $1", [p_id]);
    return res.status(200).send("Product deleted successfully");
  } catch (err) {
    console.error(err.message);
    return res.status(500).send("Failed to delete product");
  }
});

module.exports = router;
