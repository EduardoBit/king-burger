const pool = require('../config/db');

// Validar cupón desde el carrito
const validarCupon = async (req, res) => {
    const { codigo } = req.body;
    try {
        const [rows] = await pool.query(
            'SELECT * FROM cupones WHERE codigo = ? AND activo = 1', 
            [codigo]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Cupón no válido o expirado' });
        }

        res.json(rows[0]); // Devolvemos el cupón (id, codigo, porcentaje)
    } catch (error) {
        res.status(500).json({ message: 'Error validando cupón' });
    }
};

// Listar (Para Admin)
const listarCupones = async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM cupones');
    res.json(rows);
};

// Crear (Para Admin)
const crearCupon = async (req, res) => {
    const { codigo, descuento } = req.body;
    await pool.query('INSERT INTO cupones (codigo, descuento_porcentaje) VALUES (?, ?)', [codigo.toUpperCase(), descuento]);
    res.json({ message: 'Cupón creado' });
};

// Eliminar/Desactivar
const eliminarCupon = async (req, res) => {
    const { id } = req.params;
    await pool.query('DELETE FROM cupones WHERE id = ?', [id]);
    res.json({ message: 'Cupón eliminado' });
};

module.exports = { validarCupon, listarCupones, crearCupon, eliminarCupon };