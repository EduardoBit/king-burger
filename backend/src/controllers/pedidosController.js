const pool = require('../config/db');

const crearPedido = async (req, res) => {
    // Recibimos TODOS los datos del frontend
    const { cliente, items, subtotal, costo_envio, total_final, esta_pagado, tipo_pago, usuario_id } = req.body;
    
    const io = req.app.get('socketio');
    const connection = await pool.getConnection();

    // LÓGICA DE DATOS
    let tipoPagoFinal = 'CONTRAENTREGA_EFECTIVO';
    if (tipo_pago) {
        tipoPagoFinal = tipo_pago; 
    } else if (cliente.metodoPago === 'YAPE') {
        tipoPagoFinal = 'CONTRAENTREGA_DIGITAL';
    } else if (cliente.metodoPago === 'TARJETA') {
        tipoPagoFinal = 'ONLINE';
    }

    // ID del usuario
    const idUsuarioReal = usuario_id || cliente.usuario_id || 1;

    // Estado del pago
    const estadoPagoSQL = esta_pagado === true ? 1 : 0;

    const comisionCalculada = parseFloat(costo_envio) * 0.80;


    try {
        await connection.beginTransaction();

        //VALIDAR STOCK (Primero verificamos que todo se pueda vender)
        for (const item of items) {
            const [producto] = await connection.query('SELECT stock, nombre FROM productos WHERE id = ?', [item.id]);
            
            if (producto.length === 0) {
                throw new Error(`El producto ID ${item.id} no existe.`);
            }

            if (producto[0].stock < item.cantidad) {
                throw new Error(`Lo sentimos, solo quedan ${producto[0].stock} unidades de ${producto[0].nombre}.`);
            }
        }

        // VALIDAR PEDIDO ACTIVO
        const [pedidosActivos] = await connection.query(
            'SELECT id FROM pedidos WHERE usuario_id = ? AND estado_id < 5 LIMIT 1',
            [idUsuarioReal]
        );

        if (pedidosActivos.length > 0) {
            connection.release(); 
            return res.status(400).json({ 
                message: 'Ya tienes un pedido en curso. Espera a recibirlo para ordenar de nuevo.' 
            });
        }

        // 3. INSERTAR PEDIDO (Cabecera)
        const [pedidoResult] = await connection.query(`
            INSERT INTO pedidos 
            (
                usuario_id, direccion_entrega, nombre_contacto, telefono_contacto, 
                coordenadas_gps, subtotal, costo_envio, total, comision_delivery, 
                estado_id, metodo_pago, tipo_pago, monto_con_que_paga, 
                referencia_pago, esta_pagado 
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
        `, [
            idUsuarioReal,                  
            cliente.direccion,              
            cliente.nombre,                 
            cliente.telefono,               
            cliente.coordenadas || null,    
            subtotal,                       
            costo_envio,                    
            total_final,                    
            comisionCalculada,              
            cliente.metodoPago,             
            tipoPagoFinal,                  
            cliente.montoPago || null,      
            cliente.referencia_pago || null,
            estadoPagoSQL                   
        ]);

        const pedidoId = pedidoResult.insertId;

        // 4. INSERTAR DETALLES Y RESTAR STOCK (Bucle Corregido)
        // Recorremos la lista UNA sola vez
        for (const item of items) {
            // A. Guardar el detalle del plato
            await connection.query(`
                INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal, notas_cliente)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [pedidoId, item.id, item.cantidad, item.precio, item.subtotal, item.nota || '']);

            // B. Restar el stock inmediatamente
            await connection.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.id]);
        }

        await connection.commit();

        // 5. AVISAR SOCKET
        const pedidoCompleto = { 
            id: pedidoId, 
            cliente,
            items, 
            estado_id: 1, 
            total: total_final,
            fecha_creacion: new Date().toISOString() 
        };
        io.emit('nuevo_pedido_cocina', pedidoCompleto);

        res.status(201).json({ message: 'Pedido creado con éxito', pedidoId });

    } catch (error) {
        await connection.rollback();
        console.error("ERROR SQL en crearPedido:", error.message); 
        // Si el error es nuestro, lo enviamos al front. Si es SQL, error genérico.
        const mensajeError = error.message.includes('Lo sentimos') ? error.message : 'Error interno del servidor al guardar el pedido';
        res.status(500).json({ message: mensajeError });
    } finally {
        connection.release();
    }
};

const obtenerPedidosPorUsuario = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query('SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY fecha_creacion DESC', [id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error obteniendo historial' });
    }
};

const obtenerPedidosCocina = async (req, res) => {
    try {
        // Buscamos pedidos con estado 1 (Pendiente) o 2 (En preparación)
        // Hacemos un JOIN para traer los nombres de los platos
        const [rows] = await pool.query(`
            SELECT 
                p.id, p.nombre_contacto, p.fecha_creacion, p.estado_id,
                dp.cantidad, dp.notas_cliente,
                prod.nombre as producto_nombre
            FROM pedidos p
            JOIN detalles_pedido dp ON p.id = dp.pedido_id
            JOIN productos prod ON dp.producto_id = prod.id
            WHERE p.estado_id IN (1, 2)
            ORDER BY p.fecha_creacion ASC
        `);

        // Como el SQL devuelve una fila por cada plato, necesitamos agruparlos por Pedido
        const pedidosAgrupados = rows.reduce((acc, row) => {
            const pedido = acc.find(p => p.id === row.id);
            const item = {
                nombre: row.producto_nombre,
                cantidad: row.cantidad,
                notas: row.notas_cliente
            };

            if (pedido) {
                pedido.items.push(item);
            } else {
                acc.push({
                    id: row.id,
                    cliente: { nombre: row.nombre_contacto },
                    items: [item],
                    fecha: row.fecha_creacion,
                    estado_id: row.estado_id
                });
            }
            return acc;
        }, []);

        res.json(pedidosAgrupados);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error obteniendo pedidos' });
    }
};

const marcarEnPreparacion = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('socketio');

    try {
        // Actualizamos a estado 2
        await pool.query('UPDATE pedidos SET estado_id = 2 WHERE id = ?', [id]);

        // Avisamos al cliente
        io.emit('pedido_en_preparacion', { id }); 

        res.json({ message: 'Pedido en preparación' });
    } catch (error) {
        res.status(500).json({ message: 'Error actualizando estado' });
    }
};

//  Cambiar estado a "LISTO" (3)
const marcarPedidoListo = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('socketio');

    try {
        // Actualizamos estado a 3 (Listo)
        await pool.query('UPDATE pedidos SET estado_id = 3 WHERE id = ?', [id]);

        // Avisamos al Delivery (y a quien esté escuchando)
        io.emit('pedido_listo', { id, estado: 3 });
        io.emit('pedido_listo_delivery', { id });

        res.json({ message: 'Pedido marcado como listo' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error actualizando pedido' });
    }
};

const obtenerPedidosDelivery = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                p.*, 
                u.nombre_completo as nombre_cliente 
            FROM pedidos p
            LEFT JOIN usuarios u ON p.usuario_id = u.id
            WHERE p.estado_id IN (3, 4) 
            ORDER BY p.estado_id DESC, p.fecha_actualizacion ASC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error obteniendo pedidos delivery' });
    }
};

//  Marcar como "En Camino" (Estado 4)
const marcarEnCamino = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('socketio');
    // Aquí deberíamos guardar el ID del repartidor que hace la petición (req.user.id)
    // Pero por ahora lo dejamos simple.
    const ID_REPARTIDOR_SIMULADO = 4;
    try {
        await pool.query('UPDATE pedidos SET estado_id = 4, repartidor_id = ? WHERE id = ?', 
        [ID_REPARTIDOR_SIMULADO, id]);
        io.emit('pedido_en_camino', { id });
        
        res.json({ message: 'Pedido en camino y repartidor asignado' });
    } catch (error) {
        res.status(500).json({ message: 'Error al iniciar ruta' });
    }
};

//  Marcar como "Entregado" (Estado 5)
const marcarEntregado = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('socketio');

    try {
        // Ahora sí: Estado 5
        await pool.query(`
            UPDATE pedidos 
            SET estado_id = 5, esta_pagado = 1, fecha_actualizacion = NOW() 
            WHERE id = ?
        `, [id]);

        io.emit('pedido_entregado', { id }); 

        res.json({ message: 'Pedido entregado correctamente' });
    } catch (error) {
        res.status(500).json({ message: 'Error finalizando entrega' });
    }
};

const obtenerPedidoActivoUsuario = async (req, res) => {
    const { idUsuario } = req.params;
    try {
        // Buscamos el último pedido que NO esté entregado (5) ni cancelado (si tuvieras estado 6)
        const [rows] = await pool.query(`
            SELECT * FROM pedidos 
            WHERE usuario_id = ? AND estado_id < 5 
            ORDER BY id DESC LIMIT 1
        `, [idUsuario]);

        if (rows.length > 0) {
            res.json(rows[0]); // Devolvemos el pedido activo
        } else {
            res.json(null); // No tiene pedidos activos
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error verificando pedidos activos' });
    }
};

//Funcion de cancelar pedido (Estad0:6)
const cancelarPedido = async (req, res) => {
    const { id } = req.params;
    const io = req.app.get('socketio');
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // 1. OBTENER DATOS DEL PEDIDO
        const [pedido] = await connection.query(
            'SELECT estado_id, esta_pagado, tipo_pago, referencia_pago FROM pedidos WHERE id = ?', 
            [id]
        );
        
        if (pedido.length === 0) {
            connection.release();
            return res.status(404).json({ message: 'Pedido no encontrado' });
        }

        const datosPedido = pedido[0]; 

        if (datosPedido.estado_id === 5 || datosPedido.estado_id === 6) {
            connection.release();
            return res.status(400).json({ message: 'No se puede cancelar (Ya finalizado)' });
        }

        // LÓGICA DE REEMBOLSO
        let nuevoEstadoReembolso = 'NINGUNO';

        if (datosPedido.esta_pagado === 1) {
            nuevoEstadoReembolso = 'PENDIENTE';
        } 
        else if (datosPedido.referencia_pago && datosPedido.referencia_pago.length > 3) {
            nuevoEstadoReembolso = 'PENDIENTE'; 
        }

        // ACTUALIZAR ESTADO A CANCELADO (6)
        await connection.query(
            'UPDATE pedidos SET estado_id = 6, estado_reembolso = ? WHERE id = ?', 
            [nuevoEstadoReembolso, id]
        );

        // DEVOLVER STOCK
        const [detalles] = await connection.query('SELECT producto_id, cantidad FROM detalles_pedido WHERE pedido_id = ?', [id]);
        
        for (const item of detalles) {
            await connection.query(
                'UPDATE productos SET stock = stock + ? WHERE id = ?', 
                [item.cantidad, item.producto_id]
            );
        }

        await connection.commit();

        // AVISAR POR SOCKET
        io.emit('pedido_cancelado', { id, estado: 6 }); 

        res.json({ 
            message: nuevoEstadoReembolso === 'PENDIENTE'
                ? 'Pedido cancelado. VERIFICAR REEMBOLSO.' 
                : 'Pedido cancelado y stock restaurado.' 
        });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Error al cancelar' });
    } finally {
        connection.release();
    }
};

//Obtener TODOS los pedidos activos (Para el Panel Admin)
const obtenerPedidosActivosAdmin = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                p.*, 
                u.nombre_completo as cliente, 
                ep.nombre as estado_nombre,
                p.fecha_creacion
            FROM pedidos p
            JOIN usuarios u ON p.usuario_id = u.id
            JOIN estados_pedido ep ON p.estado_id = ep.id
            WHERE p.estado_id != 5 
            ORDER BY p.id DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error obteniendo pedidos' });
    }
};

const marcarReembolsado = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query("UPDATE pedidos SET estado_reembolso = 'COMPLETADO' WHERE id = ?", [id]);
        res.json({ message: 'Reembolso registrado correctamente' });
    } catch (error) {
        res.status(500).json({ message: 'Error actualizando reembolso' });
    }
};

const confirmarPagoManual = async (req, res) => {
    const { id } = req.params;
    try {
        // Actualizamos a PAGADO (1)
        await pool.query('UPDATE pedidos SET esta_pagado = 1 WHERE id = ?', [id]);
        res.json({ message: 'Pago verificado y aceptado' });
    } catch (error) {
        res.status(500).json({ message: 'Error verificando pago' });
    }
};

//Calcular ganancia del día de un repartidor específico
const obtenerGananciaDiaRepartidor = async (req, res) => {
    const { idRepartidor } = req.params;
    try {
        // Sumamos la comisión SOLO de los pedidos entregados (5) HOY por ESTE repartidor
        const [rows] = await pool.query(`
            SELECT IFNULL(SUM(comision_delivery), 0) as total
            FROM pedidos 
            WHERE repartidor_id = ? 
            AND estado_id = 5 
            AND DATE(fecha_actualizacion) = CURDATE()
        `, [idRepartidor]);

        res.json({ total: rows[0].total });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error calculando ganancias" });
    }
};

const calificarPedido = async (req, res) => {
    const { id } = req.params; // ID del pedido
    const { puntuacion, usuario_id } = req.body; // Estrellas (1-5)

    try {
        // 1. Averiguar qué productos tenía ese pedido
        const [detalles] = await pool.query('SELECT producto_id FROM detalles_pedido WHERE pedido_id = ?', [id]);

        // 2. Insertar una valoración por cada producto del pedido
        // (Estrategia simplificada: Si le das 5 estrellas al pedido, le das 5 a todo lo que comiste)
        for (const item of detalles) {
            await pool.query(`
                INSERT INTO valoraciones (pedido_id, producto_id, usuario_id, puntuacion)
                VALUES (?, ?, ?, ?)
            `, [id, item.producto_id, usuario_id, puntuacion]);
        }

        // 3. Marcar pedido como 'calificado' (Opcional, o usamos la tabla valoraciones para verificar)
        
        res.json({ message: '¡Gracias por tu calificación!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al guardar calificación' });
    }
};

// agregar al export
module.exports = { 
    crearPedido, 
    obtenerPedidosCocina,
    marcarEnPreparacion, 
    marcarPedidoListo,
    obtenerPedidosDelivery,
    marcarEnCamino, 
    marcarEntregado,
    obtenerPedidosPorUsuario,
    obtenerPedidoActivoUsuario,
    cancelarPedido,           
    obtenerPedidosActivosAdmin,
    marcarReembolsado,
    confirmarPagoManual,
    obtenerGananciaDiaRepartidor,
    calificarPedido
};
