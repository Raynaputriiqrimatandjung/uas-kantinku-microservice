const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const app = express();
const PORT = 3002;

app.use(express.json());
app.use(cors());

const db = new sqlite3.Database('./menu.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS menus (
        id_menu INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_menu TEXT,
        kategori TEXT,
        harga INTEGER,
        stok INTEGER,
        status_menu TEXT,
        gambar_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// CRUD
app.get('/menus', (req, res) => {
    db.all("SELECT * FROM menus ORDER BY id_menu DESC", [], (err, rows) => res.json(rows));
});

app.get('/menus/:id', (req, res) => {
    db.get("SELECT * FROM menus WHERE id_menu = ?", [req.params.id], (err, row) => res.json(row));
});

app.post('/menus', (req, res) => {
    const { nama_menu, kategori, harga, stok, status_menu, gambar_url } = req.body;
    db.run("INSERT INTO menus (nama_menu, kategori, harga, stok, status_menu, gambar_url) VALUES (?, ?, ?, ?, ?, ?)", 
        [nama_menu, kategori, harga, stok, status_menu, gambar_url], function(err) {
            if(err) return res.status(500).json({error: err.message});
            res.json({ id: this.lastID, message: "Menu Created" });
        });
});

app.put('/menus/:id', (req, res) => {
    const { nama_menu, kategori, harga, stok, status_menu, gambar_url } = req.body;
    db.run(`UPDATE menus SET nama_menu=?, kategori=?, harga=?, stok=?, status_menu=?, gambar_url=? WHERE id_menu=?`,
        [nama_menu, kategori, harga, stok, status_menu, gambar_url, req.params.id], (err) => res.json({message: "Menu Updated"}));
});

app.delete('/menus/:id', (req, res) => {
    db.run("DELETE FROM menus WHERE id_menu = ?", [req.params.id], (err) => res.json({message: "Menu Deleted"}));
});

app.listen(PORT, () => console.log(`[Menu Service] Ready on port ${PORT}`));