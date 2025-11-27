const pool = require('../config/db');

// Obtener todos los productos activos
const obtenerProductos = async (req, res) => {
    try {
        // Hacemos LEFT JOIN con valoraciones para calcular el promedio
        // COALESCE(AVG(...), 0) sirve para que si no tiene votos, devuelva 0 en vez de NULL
        const [rows] = await pool.query(`
            SELECT 
                p.*, 
                c.nombre as categoria_nombre,
                COALESCE(AVG(v.puntuacion), 5) as rating, -- Por defecto 5 si es nuevo (Estrategia Marketing)
                COUNT(v.id) as votos
            FROM productos p
            JOIN categorias c ON p.categoria_id = c.id
            LEFT JOIN valoraciones v ON p.id = v.producto_id
            WHERE p.activo = 1
            GROUP BY p.id
        `);
        
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener productos' });
    }
};

// Obtener un producto por ID (Útil para cuando el cliente da clic en "Ver detalle")
const obtenerProductoPorId = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener el producto' });
    }
};

const crearProducto = async (req, res) => {
    // Cuando usamos FormData en el front, los números llegan como strings, no afecta a MySQL pero tenlo en cuenta.
    const { nombre, descripcion, precio, categoria_id, stock, es_promocion, precio_promocion } = req.body;
    
    // Verificamos si se subió un archivo
    let imagen_url = req.body.imagen_url; // Por defecto usa lo que venga en texto (si hay)
    if (req.file) {
        // Si se subió archivo, construimos la URL completa
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        imagen_url = `${baseUrl}/uploads/${req.file.filename}`;
    }

    try {
        await pool.query(
            'INSERT INTO productos (nombre, descripcion, precio, categoria_id, imagen_url, stock, es_promocion, precio_promocion) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [nombre, descripcion, precio, categoria_id, imagen_url, stock, es_promocion === 'true' ? 1 : 0, precio_promocion || null]
        );
        res.json({ message: 'Producto creado exitosamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creando producto' });
    }
};

// Actualizar producto
const actualizarProducto = async (req, res) => {
    const { id } = req.params;
    
    // DEBUG: Ver qué llega
    console.log("--- INTENTANDO ACTUALIZAR PRODUCTO ID:", id, "---");
    console.log("Body recibido:", req.body);
    console.log("Archivo recibido:", req.file);

    try {
        // 1. Lógica de la Imagen
        let nuevaImagenUrl = req.body.imagen_url; // Por defecto, la que ya tenía
        
        if (req.file) {
            // Si subieron foto nueva, construimos la nueva URL
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            nuevaImagenUrl = `${baseUrl}/uploads/${req.file.filename}`;
        }

        // 2. Validación de seguridad (Evitar NULLs indeseados)
        // Si por alguna razón nombre llega vacío, no ejecutamos el SQL para evitar error
        if (!req.body.nombre) {
            throw new Error("El campo 'nombre' llegó vacío. Revisa el Frontend.");
        }

        // 3. Conversión de Tipos (FormData todo lo vuelve string)
        const esPromocion = (req.body.es_promocion === 'true' || req.body.es_promocion === '1' || req.body.es_promocion === 1) ? 1 : 0;
        const precioPromocion = (req.body.precio_promocion === '' || req.body.precio_promocion === 'null' || req.body.precio_promocion === undefined) ? null : req.body.precio_promocion;

        // 4. Ejecutar SQL
        await pool.query(
            `UPDATE productos SET 
                nombre=?, 
                descripcion=?, 
                precio=?, 
                categoria_id=?, 
                imagen_url=?, 
                stock=?, 
                es_promocion=?, 
                precio_promocion=? 
            WHERE id=?`,
            [
                req.body.nombre, 
                req.body.descripcion, 
                req.body.precio, 
                req.body.categoria_id, 
                nuevaImagenUrl, // Usamos la variable calculada
                req.body.stock, 
                esPromocion, 
                precioPromocion, 
                id
            ]
        );

        console.log("✅ Producto actualizado con éxito");
        res.json({ message: 'Producto actualizado' });

    } catch (error) {
        console.error("❌ ERROR EN ACTUALIZAR:", error); // ¡ESTO TE DIRÁ LA CAUSA EXACTA!
        res.status(500).json({ message: 'Error actualizando producto: ' + error.message });
    }
};

// Eliminar producto(cambair estado a desactivado)
const eliminarProducto = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('UPDATE productos SET activo = 0 WHERE id = ?', [id]);
        res.json({ message: 'Producto eliminado' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error eliminando producto' });
    }
};

module.exports = {
    obtenerProductos,
    obtenerProductoPorId,
    crearProducto,      
    actualizarProducto, 
    eliminarProducto
};