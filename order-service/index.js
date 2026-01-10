const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const axios = require('axios');
const app = express();
const PORT = 3003;

const MENU_SERVICE_URL = 'http://localhost:3002/menus'; 

app.use(express.json());
app.use(cors());

const db = new sqlite3.Database('./orders.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id_pesanan INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        menu_id INTEGER,
        nama_menu TEXT,
        harga_saat_pesan INTEGER,
        qty INTEGER,
        total_harga INTEGER,
        status_pesanan TEXT,
        tanggal_pesanan DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// CREATE ORDER
app.post('/orders', async (req, res) => {
    const { user_id, menu_id, qty } = req.body;
    try {
        const menuResp = await axios.get(`${MENU_SERVICE_URL}/${menu_id}`);
        const menu = menuResp.data;
        
        if (!menu || menu.stok < qty) return res.status(400).json({error: "Stok tidak mencukupi"});

        const total = menu.harga * qty;
        
        db.run(`INSERT INTO orders (user_id, menu_id, nama_menu, harga_saat_pesan, qty, total_harga, status_pesanan) 
                VALUES (?, ?, ?, ?, ?, ?, 'Pending')`, 
            [user_id, menu_id, menu.nama_menu, menu.harga, qty, total], function(err) {
                if (err) return res.status(500).json({error: err.message});
                res.json({ message: "Order Created", id: this.lastID });
            });
    } catch (error) { res.status(500).json({ error: "Gagal memproses pesanan" }); }
});

// GET ALL (Untuk Admin & User)
app.get('/orders', (req, res) => {
    const userId = req.query.user_id;
    let sql = "SELECT * FROM orders ORDER BY id_pesanan DESC";
    let params = [];
    
    if (userId) {
        sql = "SELECT * FROM orders WHERE user_id = ? ORDER BY id_pesanan DESC";
        params = [userId];
    }
    db.all(sql, params, (err, rows) => res.json(rows));
});

// UPDATE STATUS (Untuk Admin)
app.put('/orders/:id/status', (req, res) => {
    const { status } = req.body; // Pending, Diproses, Selesai
    db.run("UPDATE orders SET status_pesanan = ? WHERE id_pesanan = ?", [status, req.params.id], (err) => {
        res.json({message: "Status Updated"});
    });
});

app.listen(PORT, () => console.log(`[Order Service] Ready on port ${PORT}`));