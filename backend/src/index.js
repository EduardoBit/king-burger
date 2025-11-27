const express = require('express');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const pagosRoutes = require('./routes/pagosRoutes');
const ventasRoutes = require('./routes/ventasRoutes');
// Importar conexión a BD (para asegurar que inicie)
require('./config/db');

dotenv.config();
const productosRoutes = require('./routes/productosRoutes');
const pedidosRoutes = require('./routes/pedidosRoutes');
const categoriasRoutes = require('./routes/categoriasRoutes');
const cuponesRoutes = require('./routes/cuponesRoutes');
const authRoutes = require('./routes/authRoutes');
const app = express();
const server = http.createServer(app);

// Configuración de WebSockets
const io = new Server(server, {
    cors: {
        origin: "*", // En producción, cambia esto por la URL de tu frontend (ej: http://localhost:5173)
        methods: ["GET", "POST"]
    }
});

// Middlewares
app.use(cors());
app.use(express.json()); // Para poder recibir JSON en los POST
app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/cupones', cuponesRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/cupones', require('./routes/cuponesRoutes'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
// --- RUTAS DE PRUEBA (Luego las moveremos) ---
app.get('/', (req, res) => {
    res.send('Servidor de Delivery funcionando ');
});

// --- LÓGICA DE SOCKETS ---
io.on('connection', (socket) => {
    console.log(`⚡ Cliente conectado: ${socket.id}`);

    // Aquí escucharemos eventos futuros, ej: 'nuevo_pedido'
    socket.on('disconnect', () => {
        console.log('Cliente desconectado');
    });
});

// Guardamos 'io' en 'app' para usarlo en los controladores luego
app.set('socketio', io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});