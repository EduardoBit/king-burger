const pool = require('../config/db');

const obtenerMetricas = async (req, res) => {
    try {
        //Ventas Totales del Día
        // Usamos IFNULL para que devuelva 0 en lugar de null si no hay ventas
        const [ventasHoy] = await pool.query(`
            SELECT 
                IFNULL(SUM(total), 0) as total, 
                COUNT(*) as cantidad 
            FROM pedidos 
            WHERE DATE(fecha_creacion) = CURDATE() AND estado_id = 5
        `);

        // Ventas de los últimos 7 días (CORREGIDO)
        const [ventasSemana] = await pool.query(`
            SELECT 
                DATE_FORMAT(fecha_creacion, '%d/%m') as fecha, 
                SUM(total) as venta
            FROM pedidos 
            WHERE fecha_creacion >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND estado_id = 5
            GROUP BY DATE_FORMAT(fecha_creacion, '%d/%m')
            ORDER BY MIN(fecha_creacion) ASC
        `);

        //Top 5 Productos más vendidos
        const [topProductos] = await pool.query(`
            SELECT 
                p.nombre, 
                SUM(dp.cantidad) as vendidos
            FROM detalles_pedido dp
            JOIN productos p ON dp.producto_id = p.id
            JOIN pedidos ped ON dp.pedido_id = ped.id
            WHERE ped.estado_id = 5
            GROUP BY p.id, p.nombre
            ORDER BY vendidos DESC
            LIMIT 5
        `);

        res.json({
            hoy: ventasHoy[0],
            grafico: ventasSemana,
            top: topProductos
        });

    } catch (error) {
        // Imprimimos el error exacto en la consola negra para que lo veas
        console.error(" Error en Métricas:", error.sqlMessage || error);
        res.status(500).json({ message: 'Error calculando métricas' });
    }
};

module.exports = { obtenerMetricas };