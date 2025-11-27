const express = require('express');
const router = express.Router();
const pagosController = require('../controllers/pagosController');

router.post('/intent', pagosController.crearIntentoPago);

module.exports = router;