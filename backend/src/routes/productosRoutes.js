const express = require('express');
const router = express.Router();
const productosController = require('../controllers/productosController');
const multer = require('multer');
const path = require('path');
// CONFIGURACIÓN DE MULTER
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, 'uploads/') // Carpeta destino
    },
    filename: function (req, file, cb) {
      // Generamos un nombre único: fecha + extensión original
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname)) 
    }
});

const upload = multer({ storage: storage });

// Definir las rutas
router.get('/', productosController.obtenerProductos); // GET /api/productos
router.get('/:id', productosController.obtenerProductoPorId); // GET /api/productos/1
router.post('/', upload.single('imagen'), productosController.crearProducto);
router.put('/:id', upload.single('imagen'), productosController.actualizarProducto); 
router.delete('/:id', productosController.eliminarProducto);

module.exports = router;