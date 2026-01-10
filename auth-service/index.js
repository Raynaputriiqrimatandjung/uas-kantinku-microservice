const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(express.json());
app.use(cors());

const db = new sqlite3.Database('./users.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT, 
        reset_token TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// REGISTER
app.post('/register', (req, res) => {
    const { nama, email, password, role } = req.body;
    db.run("INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, ?)", 
        [nama, email, password, role], function(err) {
            if (err) return res.status(400).json({error: "Email sudah digunakan."});
            res.json({ message: "Registrasi berhasil." });
        });
});

// LOGIN
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    db.get("SELECT * FROM users WHERE email = ? AND password = ?", [email, password], (err, row) => {
        if (!row) return res.status(401).json({error: "Kredensial tidak valid."});
        res.json({ 
            message: "Login sukses", 
            user: { user_id: row.user_id, nama: row.nama, email: row.email, role: row.role } 
        });
    });
});

// LUPA PASSWORD (SIMULASI)
app.post('/forgot-password', (req, res) => {
    const { email } = req.body;
    const token = Math.floor(1000 + Math.random() * 9000).toString(); // Token 4 digit simple
    
    db.get("SELECT * FROM users WHERE email = ?", [email], (err, row) => {
        if (!row) return res.status(404).json({error: "Email tidak ditemukan."});
        
        db.run("UPDATE users SET reset_token = ? WHERE email = ?", [token, email], (err) => {
            // Di real app, ini dikirim via email. Di sini kita return JSON untuk demo.
            res.json({ message: "Token reset dikirim.", debug_token: token });
        });
    });
});

// RESET PASSWORD
app.post('/reset-password', (req, res) => {
    const { email, token, newPassword } = req.body;
    db.get("SELECT * FROM users WHERE email = ? AND reset_token = ?", [email, token], (err, row) => {
        if (!row) return res.status(400).json({error: "Token salah atau kadaluarsa."});
        
        db.run("UPDATE users SET password = ?, reset_token = NULL WHERE email = ?", [newPassword, email], (err) => {
            res.json({ message: "Password berhasil diubah. Silakan login." });
        });
    });
});

// UPDATE PROFIL
app.put('/profile', (req, res) => {
    const { user_id, nama, password } = req.body;
    let sql = "UPDATE users SET nama = ? WHERE user_id = ?";
    let params = [nama, user_id];

    if(password) {
        sql = "UPDATE users SET nama = ?, password = ? WHERE user_id = ?";
        params = [nama, password, user_id];
    }
    
    db.run(sql, params, (err) => {
        if(err) return res.status(500).json({error: err.message});
        res.json({message: "Profil diperbarui"});
    });
});

app.listen(PORT, () => console.log(`[Auth Service] Ready on port ${PORT}`));