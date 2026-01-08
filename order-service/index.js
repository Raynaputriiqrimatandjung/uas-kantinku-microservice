// order-service/index.js
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const axios = require('axios'); // Library untuk request ke service lain

const app = express();
const PORT = 3002; // Port khusus Order Service
const MENU_SERVICE_URL = 'http://localhost:3001/menus';

app.use(bodyParser.json());
app.use(cors());

// KONEKSI DATABASE SENDIRI (orders.db)
// Ini membuktikan pemisahan database secara fisik
const db = new sqlite3.Database('./order-service/orders.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        menu_id INTEGER,
        nama_menu_snapshot TEXT, -- Menyimpan nama menu saat dipesan (histori)
        quantity INTEGER,
        total_harga INTEGER,
        status TEXT
    )`);
});

// --- CRUD IMPLEMENTATION ---

// 1. CREATE ORDER (Komunikasi Antar Service terjadi di sini)
app.post('/orders', async (req, res) => {
    const { menu_id, quantity } = req.body;

    try {
        // LANGKAH 1: Request ke Menu Service untuk cek data & harga
        // Service Order TIDAK BOLEH akses database menu secara langsung
        const menuResponse = await axios.get(`${MENU_SERVICE_URL}/${menu_id}`);
        const menuData = menuResponse.data;

        if (!menuData) {
            return res.status(404).json({ error: "Menu tidak ditemukan di Menu Service" });
        }

        // LANGKAH 2: Hitung Total
        const total_harga = menuData.harga * quantity;

        // LANGKAH 3: Simpan ke Database Order sendiri
        db.run("INSERT INTO orders (menu_id, nama_menu_snapshot, quantity, total_harga, status) VALUES (?, ?, ?, ?, ?)", 
            [menu_id, menuData.nama, quantity, total_harga, 'DIBAYAR'], 
            function(err) {
                if (err) return res.status(500).json({error: err.message});
                res.json({ 
                    message: "Order Berhasil",
                    detail: {
                        id_order: this.lastID,
                        item: menuData.nama,
                        qty: quantity,
                        total: total_harga
                    }
                });
            }
        );

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Gagal menghubungkan ke Menu Service" });
    }
});

// 2. READ ALL ORDERS
app.get('/orders', (req, res) => {
    db.all("SELECT * FROM orders ORDER BY id DESC", [], (err, rows) => {
        if (err) return res.status(500).json({error: err.message});
        res.json(rows);
    });
});

// 3. DELETE ORDER
app.delete('/orders/:id', (req, res) => {
    db.run("DELETE FROM orders WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({error: err.message});
        res.json({ message: "History pesanan dihapus" });
    });
});

app.listen(PORT, () => {
    console.log(`[Order Service] Running on http://localhost:${PORT}`);
});