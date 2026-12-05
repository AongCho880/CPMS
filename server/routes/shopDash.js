const router = require('express').Router();
const pool = require('../db');
const shopAuth = require ('../middlewares/shopAuth');

// --- Get Shop Data ---
router.get('/shop-dashboard', shopAuth, async (req, res) => {
    
    try {
        const shop = await pool.query(
            `SELECT s_id, s_name, s_phone, s_div, s_dist, s_subdist, s_union, s_word, s_road,
                    s_location, s_photo, s_selfiephoto, s_frontnid, s_backnid
             FROM shops WHERE s_phone = $1` /* never send the password hash */,
            [req.user]
        );
       
        return res.json(shop.rows[0]);
    } catch (err) {
        console.log(err.message);
        return res.status(500).send(`Fetch error shop info \n`);
    }
});


module.exports = router;
    