#!/usr/bin/env node
/**
 * Demo data for CPMS: sample products, locations, shops, customers and reports.
 *
 *   npm run seed            (from the server/ folder)
 *
 * ⚠️  This DELETES all existing data in the database first, so it only runs with
 * the --reset flag. Never run it against a production database.
 *
 * Images are illustrations from bin/seed-images/; the ID cards are marked "SAMPLE".
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../db');

if (!process.argv.includes('--reset')) {
  console.error('This script deletes ALL data before seeding. Re-run with --reset (npm run seed) to continue.');
  process.exit(1);
}

// Load every bin/seed-images/*.jpg as a data URL (the app stores images this way)
const IMG_DIR = path.join(__dirname, 'seed-images');
const img = Object.fromEntries(fs.readdirSync(IMG_DIR).filter(f => f.endsWith('.jpg')).map(f =>
  [path.basename(f, '.jpg'), 'data:image/jpeg;base64,' + fs.readFileSync(path.join(IMG_DIR, f)).toString('base64')]));
const q = (sql, values) => pool.query(sql, values);

(async () => {
  for (const t of ['available', 'reports', 'nonregreports', 'shops', 'customers', 'products', 'locations', 'admin']) await q(`TRUNCATE ${t}`);
  await q("SELECT setval(pg_get_serial_sequence('reports','r_id'), 1, false), setval(pg_get_serial_sequence('nonregreports','r_id'), 1, false)");
  await q("SELECT setval('shops_id_seq', 10001, false), setval('p_id_seq', 20001, false), setval('c_id_seq', 60001, false)");
  const locs = [
    ['Dhaka', 'Dhaka', 'Savar', ['Ashulia', 'Tetuljhora', 'Birulia']], ['Dhaka', 'Dhaka', 'Dhamrai', ['Kushura', 'Sombhag']], ['Dhaka', 'Gazipur', 'Kaliakair', ['Mouchak', 'Fulbaria']],
    ['Chattogram', 'Chattogram', 'Hathazari', ['Fatehpur', 'Mirzapur']], ['Chattogram', 'Chattogram', 'Raozan', ['Noapara', 'Pahartali']], ['Chattogram', "Cox's Bazar", 'Ramu', ['Fatekharkul']],
    ['Sylhet', 'Sylhet', 'Beanibazar', ['Alinagar', 'Charkhai']], ['Rajshahi', 'Rajshahi', 'Paba', ['Haripur', 'Parila']], ['Khulna', 'Khulna', 'Dumuria', ['Atlia', 'Sharafpur']],
    ['Barishal', 'Barishal', 'Bakerganj', ['Charamaddi']], ['Rangpur', 'Rangpur', 'Mithapukur', ['Ranipukur']], ['Mymensingh', 'Mymensingh', 'Trishal', ['Dhanikhola']],
  ];
  for (const [div, dist, upa, unions] of locs) for (const u of unions) await q('INSERT INTO locations VALUES ($1,$2,$3,$4)', [u, upa, dist, div]);

  const products = [['Rice (Miniket, 1 kg)', 72, 66, 'Grains', 'rice'], ['Lentils (Masoor, 1 kg)', 135, 125, 'Pulses', 'lentil'], ['Soybean Oil (1 L)', 167, 158, 'Edible Oil', 'oil'],
    ['Sugar (1 kg)', 130, 122, 'Essentials', 'sugar'], ['Onion (1 kg)', 60, 52, 'Vegetables', 'onion'], ['Potato (1 kg)', 45, 38, 'Vegetables', 'potato'],
    ['Eggs (1 dozen)', 145, 136, 'Protein', 'egg'], ['Atta Flour (1 kg)', 55, 50, 'Grains', 'flour'], ['Salt (1 kg)', 42, 38, 'Essentials', 'salt']];
  const pid = [];
  for (const [n, r, w, c, i] of products) pid.push((await q('INSERT INTO products (p_name,r_price,w_price,p_category,image_data) VALUES ($1,$2,$3,$4,$5) RETURNING p_id', [n, r, w, c, img[i]])).rows[0].p_id);

  const pw = await bcrypt.hash('demo1234', 10);
  const shops = [['Rahman General Store', '01711000001', 'Dhaka', 'Dhaka', 'Savar', 'Ashulia', 'Ward 4', 'Bypail Road', 'shop1', '23.9101,90.3266'],
    ['Karim Bazar', '01811000002', 'Chattogram', 'Chattogram', 'Hathazari', 'Fatehpur', 'Ward 2', 'College Road', 'shop2', '22.4960,91.8081'],
    ['Sylhet Mart', '01911000003', 'Sylhet', 'Sylhet', 'Beanibazar', 'Alinagar', 'Ward 1', 'Main Road', 'shop3', '24.8270,92.1580'],
    ['Padma Grocery', '01611000004', 'Rajshahi', 'Rajshahi', 'Paba', 'Haripur', 'Ward 6', 'Station Road', 'shop4', '24.3610,88.6010']];
  const sid = [];
  for (const s of shops) sid.push((await q(`INSERT INTO shops (s_name,s_phone,s_password,s_div,s_dist,s_subdist,s_union,s_word,s_road,s_frontNID,s_backNID,s_Photo,s_selfiePhoto,s_location)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING s_id`, [s[0], s[1], pw, s[2], s[3], s[4], s[5], s[6], s[7], img.nidFront, img.nidBack, img[s[8]], img.selfie, s[9]])).rows[0].s_id);
  for (const [si, list] of [[0, [0, 1, 2, 3, 4, 6]], [1, [0, 2, 3, 5, 7]], [2, [0, 1, 4, 8]], [3, [2, 3, 6]]]) for (const p of list) await q('INSERT INTO available VALUES ($1,$2)', [pid[p], sid[si]]);

  await q(`INSERT INTO customers (c_name,c_phone,c_password,c_frontNID,c_backNID,c_selfiePhoto) VALUES ('Nusrat Jahan','01700000011',$1,$2,$3,$4),('Tanvir Ahmed','01800000022',$1,$2,$3,$4)`, [pw, img.nidFront, img.nidBack, img.selfie]);
  await q('INSERT INTO admin VALUES ($1,$2)', ['admin@cpms.demo', pw]);

  const reg = [[0, 'Soybean Oil (1 L)', 'Charged 190 Tk for 1 L soybean oil; the fixed retail price is 167 Tk.', 'Unsolved', 1], [0, 'Sugar (1 kg)', 'Sugar sold at 145 Tk per kg.', 'Unsolved', 2],
    [1, 'Rice (Miniket, 1 kg)', 'Rice sold at 85 Tk/kg, no price list displayed.', 'Unsolved', 3], [2, 'Onion (1 kg)', 'Onion price 80 Tk/kg.', 'Solved', 6], [3, 'Eggs (1 dozen)', 'Eggs sold at 165 Tk per dozen.', 'Solved', 8]];
  for (const [si, p, d, st, days] of reg) { const s = shops[si];
    await q(`INSERT INTO reports (s_id,s_name,s_phone,s_div,s_dist,s_subdist,s_union,s_word,s_road,s_location,c_phone,c_name,c_frontNID,c_backNID,c_selfiePhoto,s_report_description,date_time,p_name,p_photo,s_photo,status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'01700000011','Nusrat Jahan',$11,$12,$13,$14,now()-($15||' days')::interval,$16,$17,$18,$19)`,
      [sid[si], s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[9], img.nidFront, img.nidBack, img.selfie, d, days, p, img.receipt, img[s[8]], st]); }
  const non = [['Mayer Doa Store', 'Dhaka', 'Gazipur', 'Kaliakair', 'Mouchak', 'Ward 3', 'Bazar Road', 'Potato (1 kg)', 'Potatoes sold at 60 Tk/kg.', 'Unsolved', 2],
    ['Haque Traders', 'Khulna', 'Khulna', 'Dumuria', 'Atlia', 'Ward 5', 'Ghat Road', 'Lentils (Masoor, 1 kg)', 'Lentils sold at 160 Tk/kg.', 'Unsolved', 4],
    ['Rupali Store', 'Chattogram', 'Chattogram', 'Raozan', 'Noapara', 'Ward 1', 'Hospital Road', 'Soybean Oil (1 L)', 'Bottled oil sold above MRP.', 'Solved', 9]];
  for (const n of non) await q(`INSERT INTO nonregreports (s_name,s_div,s_dist,s_subdist,s_union,s_word,s_road,s_location,s_photo,p_name,p_photo,c_name,c_phone,c_frontnid,c_backnid,c_selfiephoto,s_report_description,date_time,status)
    VALUES ($1,$2,$3,$4,$5,$6,$7,'',$8,$9,$10,'Tanvir Ahmed','01800000022',$11,$12,$13,$14,now()-($15||' days')::interval,$16)`,
    [n[0], n[1], n[2], n[3], n[4], n[5], n[6], img.shop2, n[7], img.receipt, img.nidFront, img.nidBack, img.selfie, n[8], n[10], n[9]]);
  console.log(`Seeded ${pid.length} products, ${sid.length} shops, 2 customers, ${reg.length + non.length} reports.`);
  console.log('\nDemo logins (password for all: demo1234)');
  console.log('  Admin    (admin app):          admin@cpms.demo');
  console.log('  Shop     (shop app):           01711000001  (shop ID 10001)');
  console.log('  Customer (shop app):           01700000011');
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
