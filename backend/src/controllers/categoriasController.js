const pool = require('../config/db');

// Obtener todas
const obtenerCategorias = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM categorias');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener categorías' });
    }
};

// Crear nueva
const crearCategoria = async (req, res) => {
    const { nombre, descripcion, imagen_url } = req.body;
    try {
        await pool.query('INSERT INTO categorias (nombre, descripcion, imagen_url) VALUES (?, ?, ?)', 
        [nombre, descripcion, imagen_url]);
        res.json({ message: 'Categoría creada' });
    } catch (error) {
        res.status(500).json({ message: 'Error creando categoría' });
    }
};

const actualizarCategoria = async (req, res) => {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;
    try {
        await pool.query('UPDATE categorias SET nombre = ?, descripcion = ? WHERE id = ?', 
        [nombre, descripcion, id]);
        res.json({ message: 'Categoría actualizada' });
    } catch (error) {
        res.status(500).json({ message: 'Error actualizando categoría' });
    }
};

// Eliminar (Solo si no tiene productos, idealmente)
const eliminarCategoria = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM categorias WHERE id = ?', [id]);
        res.json({ message: 'Categoría eliminada' });
    } catch (error) {
        // Si falla suele ser por llave foránea (tiene platos asociados)
        res.status(400).json({ message: 'No se puede eliminar: Quizás tiene platos asociados.' });
    }
};

module.exports = { obtenerCategorias, crearCategoria,actualizarCategoria, eliminarCategoria };