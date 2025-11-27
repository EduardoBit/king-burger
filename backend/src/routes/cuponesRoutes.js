const express = require('express');
const router = express.Router();
const cuponesController = require('../controllers/cuponesController');

router.post('/validar', cuponesController.validarCupon);
// Rutas admin
router.get('/', cuponesController.listarCupones);
router.post('/', cuponesController.crearCupon);
router.delete('/:id', cuponesController.eliminarCupon);

module.exports = router;