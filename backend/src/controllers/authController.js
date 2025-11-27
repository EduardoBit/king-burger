const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.JWT_SECRET || 'mi_secreto_super_seguro'; 

const register = async (req, res) => {
    const { nombre, email, password, telefono } = req.body;
    try {
        const [existente] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (existente.length > 0) return res.status(400).json({ message: 'El correo ya está registrado' });

        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        const [result] = await pool.query(
            'INSERT INTO usuarios (nombre_completo, email, password_hash, telefono, rol_id) VALUES (?, ?, ?, ?, 2)',
            [nombre, email, hash, telefono]
        );

        const token = jwt.sign({ id: result.insertId, rol: 2 }, SECRET_KEY, { expiresIn: '30d' });

        res.json({ 
            token, 
            user: { 
                id: result.insertId, 
                nombre, 
                email, 
                telefono, 
                direccion: '',
                rol: 2 
            } 
        });

    } catch (error) {
        res.status(500).json({ message: 'Error en registro' });
    }
};

const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (users.length === 0) return res.status(400).json({ message: 'Usuario no encontrado' });

        const user = users[0];
        const validPass = await bcrypt.compare(password, user.password_hash);
        if (!validPass) return res.status(400).json({ message: 'Contraseña incorrecta' });

        const token = jwt.sign({ id: user.id, rol: user.rol_id }, SECRET_KEY, { expiresIn: '30d' });
        res.json({ 
            token, 
            user: { 
                id: user.id, 
                nombre: user.nombre_completo, 
                email: user.email, 
                telefono: user.telefono,           
                direccion: user.direccion_default,   
                rol: user.rol_id 
            } 
        });

    } catch (error) {
        res.status(500).json({ message: 'Error en login' });
    }
};

const socialLogin = async (req, res) => {
    const { email, nombre, googleId } = req.body;

    try {
        const [users] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        
        let user = null;

        if (users.length > 0) {
            user = users[0];
        } else {
            const dummyPassword = await bcrypt.hash(googleId + "secret", 10);
            const [result] = await pool.query(
                'INSERT INTO usuarios (nombre_completo, email, password_hash, rol_id) VALUES (?, ?, ?, 2)',
                [nombre, email, dummyPassword]
            );
            const [newUser] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [result.insertId]);
            user = newUser[0];
        }

        const token = jwt.sign({ id: user.id, rol: user.rol_id }, SECRET_KEY, { expiresIn: '30d' });

        console.log("Login Social Exitoso. Datos recuperados:", user); // Debug

        // --- AQUÍ TAMBIÉN FALTABA ---
        res.json({ 
            token, 
            user: { 
                id: user.id, 
                nombre: user.nombre_completo, 
                email: user.email, 
                telefono: user.telefono,           
                direccion: user.direccion_default, 
                rol: user.rol_id 
            } 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en login social' });
    }
};

const completarPerfil = async (req, res) => {
    const { id } = req.params;
    const { telefono, direccion } = req.body;

    try {
        await pool.query(
            'UPDATE usuarios SET telefono = ?, direccion_default = ? WHERE id = ?',
            [telefono, direccion, id]
        );

        const [users] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
        const user = users[0];

        res.json({ 
            message: 'Perfil actualizado',
            user: { 
                id: user.id, 
                nombre: user.nombre_completo, 
                email: user.email, 
                telefono: user.telefono, 
                direccion: user.direccion_default, 
                rol: user.rol_id 
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error actualizando perfil' });
    }
};

module.exports = { register, login, socialLogin, completarPerfil };