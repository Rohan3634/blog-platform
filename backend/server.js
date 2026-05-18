const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');
const auth = require('./auth');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// --- AUTH ROUTER ---
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (username, email, password) VALUES (?, ?, ?)`, 
        [username, email, hashedPassword], function(err) {
            if (err) return res.status(400).json({ error: "Username or Email already exists." });
            res.status(201).json({ message: "User registered successfully!" });
        });
    } catch {
        res.status(500).json({ error: "Server error" });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err || !user) return res.status(400).json({ error: "User not found" });
        
        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ error: "Invalid password" });

        const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET);
        res.json({ token, user: { id: user.id, username: user.username } });
    });
});

// --- POSTS ROUTER ---
app.get('/api/posts', (req, res) => {
    db.all(`SELECT posts.*, users.username FROM posts JOIN users ON posts.user_id = users.id ORDER BY created_at DESC`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/api/posts/:id', (req, res) => {
    db.get(`SELECT posts.*, users.username FROM posts JOIN users ON posts.user_id = users.id WHERE posts.id = ?`, [req.params.id], (err, post) => {
        if (err || !post) return res.status(404).json({ error: "Post not found" });
        res.json(post);
    });
});

app.post('/api/posts', auth, (req, res) => {
    const { title, content } = req.body;
    db.run(`INSERT INTO posts (title, content, user_id) VALUES (?, ?, ?)`, [title, content, req.user.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, content, user_id: req.user.id });
    });
});

app.delete('/api/posts/:id', auth, (req, res) => {
    db.run(`DELETE FROM posts WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id], function(err) {
        if (this.changes === 0) return res.status(401).json({ error: "Unauthorized or Post missing" });
        res.json({ message: "Post deleted" });
    });
});

// --- COMMENTS ROUTER ---
app.get('/api/posts/:id/comments', (req, res) => {
    db.all(`SELECT comments.*, users.username FROM comments JOIN users ON comments.user_id = users.id WHERE post_id = ? ORDER BY created_at ASC`, [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/posts/:id/comments', auth, (req, res) => {
    const { content } = req.body;
    db.run(`INSERT INTO comments (content, post_id, user_id) VALUES (?, ?, ?)`, [content, req.params.id, req.user.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, content, post_id: req.params.id, username: req.user.username });
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server executing safely on port ${PORT}`));