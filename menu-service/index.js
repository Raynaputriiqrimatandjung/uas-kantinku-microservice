// menu-service/index.js
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = 3001; // Port khusus Menu Service

app.use(bodyParser.json());
app.use(cors());

// KONEKSI DATABASE SENDIRI (menu.db)
const db = new sqlite3.Database('./menu-service/menu.db');

// Inisialisasi Tabel
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS menus (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT,
        harga INTEGER,
        stok INTEGER
    )`);
});

// --- CRUD IMPLEMENTATION ---

// 1. CREATE MENU
app.post('/menus', (req, res) => {
    const { nama, harga, stok } = req.body;
    db.run("INSERT INTO menus (nama, harga, stok) VALUES (?, ?, ?)", 
        [nama, harga, stok], 
        function(err) {
            if (err) return res.status(500).json({error: err.message});
            res.json({ id: this.lastID, nama, harga, stok, status: "Berhasil dibuat" });
        }
    );
});

// 2. READ ALL MENUS
app.get('/menus', (req, res) => {
    db.all("SELECT * FROM menus", [], (err, rows) => {
        if (err) return res.status(500).json({error: err.message});
        res.json(rows);
    });
});

// 3. READ SINGLE MENU (Penting untuk komunikasi antar service)
app.get('/menus/:id', (req, res) => {
    db.get("SELECT * FROM menus WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json({error: err.message});
        if (!row) return res.status(404).json({error: "Menu tidak ditemukan"});
        res.json(row);
    });
});

// 4. UPDATE MENU
app.put('/menus/:id', (req, res) => {
    const { nama, harga, stok } = req.body;
    db.run("UPDATE menus SET nama = ?, harga = ?, stok = ? WHERE id = ?", 
        [nama, harga, stok, req.params.id], 
        function(err) {
            if (err) return res.status(500).json({error: err.message});
            res.json({ message: "Menu berhasil diupdate" });
        }
    );
});

// 5. DELETE MENU
app.delete('/menus/:id', (req, res) => {
    db.run("DELETE FROM menus WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({error: err.message});
        res.json({ message: "Menu berhasil dihapus" });
    });
});

app.listen(PORT, () => {
    console.log(`[Menu Service] Running on http://localhost:${PORT}`);
});