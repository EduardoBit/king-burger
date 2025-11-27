const express = require('express');
const router = express.Router();
const pedidosController = require('../controllers/pedidosController');

// POST /api/pedidos
console.log("DEBUG CONTROLADOR:", pedidosController);
router.post('/', pedidosController.crearPedido);
router.get('/cocina', pedidosController.obtenerPedidosCocina); // Cargar lista inicial
router.patch('/:id/preparando', pedidosController.marcarEnPreparacion);
router.patch('/:id/listo', pedidosController.marcarPedidoListo);
router.get('/delivery', pedidosController.obtenerPedidosDelivery);
router.patch('/:id/en-camino', pedidosController.marcarEnCamino);
router.patch('/:id/entregado', pedidosController.marcarEntregado);
router.get('/usuario/:id', pedidosController.obtenerPedidosPorUsuario);
router.get('/activo/:idUsuario', pedidosController.obtenerPedidoActivoUsuario);
router.patch('/:id/cancelar', pedidosController.cancelarPedido); // Ruta para cancelar
router.get('/activos-admin', pedidosController.obtenerPedidosActivosAdmin); // Ruta para el panel admin
router.patch('/:id/reembolsar', pedidosController.marcarReembolsado); //Ruta para el reembolso desde admin
router.patch('/:id/confirmar-pago', pedidosController.confirmarPagoManual); //Confirmacion de pago por yape
router.get('/ganancia-dia/:idRepartidor', pedidosController.obtenerGananciaDiaRepartidor);//Funcion de ver el total(ganacias) en delivery
router.post('/:id/calificar', pedidosController.calificarPedido);//calificacion de pedidos
module.exports = router;