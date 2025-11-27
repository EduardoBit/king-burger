import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { toast } from 'sonner';
import { 
    ShoppingCart, X, Plus, Flame, Search, Clock, CheckCircle, Bike, 
    Navigation, LocateFixed, MapPin, Star, ChevronRight, LogOut, List, CreditCard,
    Instagram, Facebook, Twitter, 
    User as UserIcon, Lock as LockIcon, Mail as MailIcon, Phone as PhoneIcon,ChevronLeft,
    Pizza, Coffee, Drumstick, Utensils, IceCream 
} from 'lucide-react';
import { useCarrito } from '../context/CarritoContext';
import { useAuth } from '../context/AuthContext';
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const socket = io('http://localhost:3000');

// --- DATOS ESTÁTICOS ---
const HERO_SLIDES = [
    {
        id: 1,
        title: "SABOR LEGENDARIO",
        subtitle: "La mejor carne a la parrilla de la ciudad.",
        bg: "from-red-900 to-[#0a0a0a]",
        img: "/logo.png",
        badge: " A LA PARRILLA"
    },
    {
        id: 2,
        title: "MARTES DE 2x1",
        subtitle: "Compra una Royal y llévate la segunda gratis.",
        bg: "from-yellow-700 to-[#0a0a0a]",
        img: "/logo.png", 
        badge: " OFERTA LIMITADA"
    },
    {
        id: 3,
        title: "DELIVERY FLASH",
        subtitle: "Llegamos a tu puerta en menos de 30 minutos.",
        bg: "from-blue-900 to-[#0a0a0a]",
        img: "/logo.png",
        badge: " ENVÍO RÁPIDO"
    }
];


const ProductoSkeleton = () => (
  <div className="bg-white rounded-[2rem] p-4 shadow-sm border border-gray-100 flex flex-col animate-pulse">
    <div className="h-52 w-full bg-gray-200 rounded-[1.5rem] mb-4"></div>
    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2 mx-auto"></div>
    <div className="h-6 bg-gray-300 rounded w-3/4 mb-4 mx-auto"></div>
    <div className="mt-auto flex justify-between items-center px-2">
        <div className="h-6 bg-gray-200 rounded w-1/4"></div>
        <div className="h-10 w-10 bg-gray-200 rounded-xl"></div>
    </div>
  </div>
);


const ClienteMenu = () => {
  const { user, login, logout } = useAuth();
  const { carrito, total, agregarAlCarrito, eliminarDelCarrito, limpiarCarrito } = useCarrito();
  const stripe = useStripe();
  const elements = useElements();

  // Estados UI
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [esRegistro, setEsRegistro] = useState(false);
  const [mostrarPerfil, setMostrarPerfil] = useState(false);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [mostrarTracking, setMostrarTracking] = useState(false);
  const [mostrarCompletarPerfil, setMostrarCompletarPerfil] = useState(false);
  const [mostrarCalificacion, setMostrarCalificacion] = useState(false);
  const [loading, setLoading] = useState(true);
  const [procesandoPago, setProcesandoPago] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempProfileData, setTempProfileData] = useState({ telefono: '', direccion: '' }); 
  const ofertasRef = useRef(null);
  const favoritosRef = useRef(null);

  // Estados Data
  const [productos, setProductos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [notaProducto, setNotaProducto] = useState('');
  const [pedidoActivo, setPedidoActivo] = useState(null);
  const [estrellasSeleccionadas, setEstrellasSeleccionadas] = useState(0);

  //Cobertura
  const [modalCobertura, setModalCobertura] = useState(false); // Para mostrar el mapa/aviso
  const [direccionConfirmada, setDireccionConfirmada] = useState(false); // Si ya validó
  const RADIO_MAXIMO_KM = 6.0;
  
  // Forms
  const [formAuth, setFormAuth] = useState({ email: '', password: '', nombre: '', telefono: '' });
  const [datosCliente, setDatosCliente] = useState({nombre: '', direccion: '', telefono: '', metodoPago: 'EFECTIVO', montoPago: '', referencia: ''});
  const [datosFaltantes, setDatosFaltantes] = useState({ telefono: '', direccion: '' });
  
  // Business Logic
  const [ubicacionGPS, setUbicacionGPS] = useState(null);
  const [costoEnvio, setCostoEnvio] = useState(5.00);
  const [cuponInput, setCuponInput] = useState('');
  const [descuentoAplicado, setDescuentoAplicado] = useState(null);

  const horaActual = new Date().getHours();
  const estaAbierto = horaActual >= 10 && horaActual < 24;
  const RESTAURANTE_GPS = { lat: -6.77137, lng: -79.8447 };

  // Cálculos
  const subtotalReal = total; 
  const montoDescuento = descuentoAplicado ? (subtotalReal * descuentoAplicado.descuento_porcentaje / 100) : 0;
  const subtotalConDescuento = subtotalReal - montoDescuento;
  const granTotal = subtotalConDescuento + costoEnvio; 


  // --- EFECTOS ---
  useEffect(() => {
    const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    axios.get('http://localhost:3000/api/productos').then(res => {
      setProductos(res.data);
      setLoading(false);
    });

    if (user) {
        axios.get(`http://localhost:3000/api/pedidos/activo/${user.id}`)
            .then(res => {
                if (res.data) {
                    setPedidoActivo({ id: res.data.id, estado: res.data.estado_id });
                    if(res.data.estado_id === 5) setMostrarCalificacion(true);
                } else {
                    setPedidoActivo(null);
                }
            })
            .catch(err => console.error(err));
            
        setDatosCliente(prev => ({ 
            ...prev, 
            nombre: prev.nombre || user.nombre || '', 
            telefono: prev.telefono || user.telefono || '', 
            direccion: prev.direccion || user.direccion || ''
        }));
    } else {
        setPedidoActivo(null);
        setDatosCliente({ nombre: '', direccion: '', telefono: '', metodoPago: 'EFECTIVO', montoPago: '', referencia: '' });
    }

    const handlePedidoUpdate = (id, estado) => actualizarEstadoPedido(id, estado);
    const handleCancel = ({ id }) => {
        setPedidoActivo(prev => {
            if (prev && prev.id === parseInt(id)) {
                localStorage.removeItem('pedidoActivo');
                setMostrarTracking(false);
                setMostrarCalificacion(false); 
                toast.success("Tu pedido ha sido cancelado.");
                return null;
            }
            return prev;
        });
    };

    socket.on('pedido_en_preparacion', ({ id }) => handlePedidoUpdate(id, 2));
    socket.on('pedido_listo', ({ id }) => handlePedidoUpdate(id, 3));
    socket.on('pedido_en_camino', ({ id }) => handlePedidoUpdate(id, 4));
    socket.on('pedido_entregado', ({ id }) => handlePedidoUpdate(id, 5));
    socket.on('pedido_cancelado', handleCancel);

    return () => {
        socket.off('pedido_en_preparacion');
        socket.off('pedido_listo');
        socket.off('pedido_en_camino');
        socket.off('pedido_entregado');
        socket.off('pedido_cancelado');
    };
  }, [user]);

  useEffect(() => {
      if (mostrarPerfil && user) {
          axios.get(`http://localhost:3000/api/pedidos/usuario/${user.id}`)
              .then(res => setHistorial(res.data))
              .catch(err => console.error(err));
          setTempProfileData({
              telefono: user.telefono || '',
              direccion: user.direccion || ''
          });
          setIsEditingProfile(false); 
      }
  }, [mostrarPerfil, user]);

  useEffect(() => {
      if (ubicacionGPS) {
          const [lat1, lon1] = ubicacionGPS.split(',').map(Number);
          const R = 6371; 
          const dLat = (RESTAURANTE_GPS.lat - lat1) * (Math.PI / 180);
          const dLon = (RESTAURANTE_GPS.lng - lon1) * (Math.PI / 180);
          const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * (Math.PI/180)) * Math.cos(RESTAURANTE_GPS.lat * (Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          const dist = R * c;
          
          let nuevoCosto = 3.00 + (dist * 1.3 * 1.50);
          nuevoCosto = Math.max(5.00, Math.ceil(nuevoCosto * 2) / 2); 
          setCostoEnvio(nuevoCosto);
      } else {
          setCostoEnvio(5.00);
      }
  }, [ubicacionGPS]);

  // --- FUNCIONES ---
  const actualizarEstadoPedido = (id, nuevoEstado) => {
      setPedidoActivo(prev => {
          if (prev && prev.id === parseInt(id)) {
              if(nuevoEstado === 5) {
                  setTimeout(() => { 
                      setMostrarTracking(false); 
                      setMostrarCalificacion(true); 
                  }, 3000);
              }
              return { ...prev, estado: nuevoEstado };
          }
          return prev;
      });
  };

  const actualizarPerfil = async () => {
      try {
          const res = await axios.put(`http://localhost:3000/api/auth/completar/${user.id}`, tempProfileData);
          
          // Actualizamos el contexto y localStorage con los nuevos datos reales
          const token = localStorage.getItem('fastfood_token');
          login(res.data.user, token);
          
          setIsEditingProfile(false);
          toast.success("¡Datos actualizados correctamente!");
      } catch (error) {
          toast.error("Error al actualizar perfil");
      }
  };

  const enviarCalificacion = async () => {
      if(estrellasSeleccionadas === 0) return;
      if(!pedidoActivo?.id) return;

      try {
          await axios.post(`http://localhost:3000/api/pedidos/${pedidoActivo.id}/calificar`, {
              puntuacion: estrellasSeleccionadas,
              usuario_id: user.id
          });
          toast.success("¡Gracias por tu opinión!");
          setMostrarCalificacion(false);
          setPedidoActivo(null);
          localStorage.removeItem('pedidoActivo');
          const res = await axios.get('http://localhost:3000/api/productos');
          setProductos(res.data);
      } catch (error) { toast.error("Error al calificar"); }
  };

  const obtenerUbicacion = () => {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
            setUbicacionGPS(`${pos.coords.latitude},${pos.coords.longitude}`);
            toast.success("¡Ubicación GPS agregada!");
        }, () => toast.warning("Error al obtener GPS."));
    }
  };

  const calcularDistanciaKm = (lat1, lon1, lat2, lon2) => {
      const R = 6371; 
      const dLat = (lat2 - lat1) * (Math.PI / 180);
      const dLon = (lon2 - lon1) * (Math.PI / 180);
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c; 
  };

  // 2. LUEGO: Definir validarCobertura (Ahora sí encuentra la función de arriba)
  const validarCobertura = () => {
      if (!ubicacionGPS) {
          toast.warning("Por favor usa el botón de GPS para ubicarte.");
          return;
      }
      const [latCliente, lngCliente] = ubicacionGPS.split(',').map(Number);
      
      // Llamada a la función que YA EXISTE arriba
      const distancia = calcularDistanciaKm(RESTAURANTE_GPS.lat, RESTAURANTE_GPS.lng, latCliente, lngCliente);
      
      if (distancia > RADIO_MAXIMO_KM) {
          toast.error(`Estás fuera de zona (${distancia.toFixed(1)}km).`, { description: `Solo repartimos a ${RADIO_MAXIMO_KM}km a la redonda.` });
          setDireccionConfirmada(false);
      } else {
          toast.success("¡Tienes cobertura!", { description: "Puedes realizar tu pedido." });
          setDireccionConfirmada(true);
          setModalCobertura(false); 
          
          let nuevoCosto = 3.00 + (distancia * 1.3 * 1.50);
          nuevoCosto = Math.max(5.00, Math.ceil(nuevoCosto * 2) / 2);
          setCostoEnvio(nuevoCosto);
      }
  };
  

   //Funcion de desplazamiento
  const scroll = (ref, direction) => {
      if (ref.current) {
          const { current } = ref;
          const scrollAmount = 320;
          current.scrollBy({ 
              left: direction === 'left' ? -scrollAmount : scrollAmount, 
              behavior: 'smooth' 
          });
      }
  };

  
  const agregarConNota = () => {
    if (!direccionConfirmada) {
          setModalCobertura(true);
          toast.info("Primero confirma tu ubicación de entrega");
          return;
      }
      if(!productoSeleccionado) return;
      const precioFinal = parseFloat(productoSeleccionado.es_promocion === 1 && productoSeleccionado.precio_promocion > 0 
        ? productoSeleccionado.precio_promocion : productoSeleccionado.precio);
      const productoConNota = { 
          ...productoSeleccionado, 
          nombre: productoSeleccionado.nombre + (notaProducto ? ` (${notaProducto})` : ''),
          precio: precioFinal,
          nota: notaProducto 
      };
      agregarAlCarrito(productoConNota);
      setProductoSeleccionado(null); setNotaProducto('');
      toast.success('Agregado al carrito');
  };
  
  const aplicarCupon = async () => {
    if(!cuponInput) return;
    try {
        const res = await axios.post('http://localhost:3000/api/cupones/validar', { codigo: cuponInput });
        setDescuentoAplicado(res.data);
        toast.success(`¡Descuento del ${res.data.descuento_porcentaje}% aplicado!`);
    } catch (error) { toast.error("Cupón inválido"); setDescuentoAplicado(null); }
  };

  const handleAuth = async (e) => {
      e.preventDefault();
      const url = esRegistro ? 'http://localhost:3000/api/auth/register' : 'http://localhost:3000/api/auth/login';
      try {
          const res = await axios.post(url, formAuth);
          login(res.data.user, res.data.token);
          setMostrarLogin(false);
          if(carrito.length > 0) setMostrarCarrito(true); 
          toast.success(`¡Bienvenido, ${res.data.user.nombre}!`);
      } catch (error) { toast.error(error.response?.data?.message || "Error de autenticación"); }
  };

  const handleGoogleLogin = async () => {
    try {
        googleProvider.setCustomParameters({ prompt: 'select_account' });
        const result = await signInWithPopup(auth, googleProvider);
        const res = await axios.post('http://localhost:3000/api/auth/social-login', {
            email: result.user.email, nombre: result.user.displayName, googleId: result.user.uid
        });
        login(res.data.user, res.data.token);
        setMostrarLogin(false);
        toast.success(`¡Conectado con Google!`);
     if(carrito.length > 0) setMostrarCarrito(true);
    } catch (error) { toast.error("Error al iniciar con Google"); }
  };

  const guardarDatosFaltantes = async (e) => {
      e.preventDefault();
      if(!user) return;
      try {
          const res = await axios.put(`http://localhost:3000/api/auth/completar/${user.id}`, datosFaltantes);
          const tokenGuardado = localStorage.getItem('fastfood_token');
          login(res.data.user, tokenGuardado);
          setMostrarCompletarPerfil(false);
          toast.success("¡Perfil completado!");
          if(carrito.length > 0) setMostrarCarrito(true);
      } catch (error) { toast.error("Error al guardar"); }
  };

  const handleLogout = async () => { 
      try { await signOut(auth); } catch (e) {}
      logout(); setMostrarPerfil(false); setMostrarCarrito(false); setMostrarLogin(false);
      toast.success("Sesión cerrada.");
  };

  const handleInputChange = (e) => {
      const { name, value } = e.target;
      if (name === 'telefono' || (name === 'referencia' && datosCliente.metodoPago === 'YAPE')) {
          const val = value.replace(/[^0-9]/g, '');
          if (name === 'referencia' && val.length > 8) return;
          if (name === 'telefono' && val.length > 9) return;
          setDatosCliente(prev => ({ ...prev, [name]: val }));
          return;
      }
      if (name === 'montoPago') { if (/^\d*\.?\d*$/.test(value)) setDatosCliente(prev => ({ ...prev, [name]: value })); return; }
      setDatosCliente(prev => ({ ...prev, [name]: value }));
  };


  const enviarPedido = async (e) => {
    e.preventDefault();
    if (!user) { setMostrarCarrito(false); setMostrarLogin(true); return; }
    if (user.rol !== 2 && !confirm(`Logueado como Staff. ¿Continuar?`)) return;
    if (datosCliente.metodoPago === 'EFECTIVO' && parseFloat(datosCliente.montoPago || 0) < granTotal) { toast.error('Monto insuficiente'); return; }
    if (datosCliente.telefono.length < 9) { toast.error('Teléfono inválido'); return; }
    if (datosCliente.metodoPago === 'YAPE' && datosCliente.referencia.length !== 8) { toast.error('Código Yape inválido'); return; }
    if (user) {
        const datosParaActualizar = {};
        let actualizar = false;
        if (!user.telefono && datosCliente.telefono) {
            datosParaActualizar.telefono = datosCliente.telefono;
            actualizar = true;
        }
        if (!user.direccion && datosCliente.direccion) {
            datosParaActualizar.direccion = datosCliente.direccion;
            actualizar = true;
        }
        if (actualizar) {
            axios.put(`http://localhost:3000/api/auth/completar/${user.id}`, {
                telefono: datosCliente.telefono, 
                direccion: datosCliente.direccion 
            }).then(res => {
                console.log("Perfil actualizado automáticamente con datos del pedido");
            }).catch(err => console.error("No se pudo autoguardar perfil", err));
        }
    }

    let pagoExitoso = false;
    if (user && (!user.telefono || !user.direccion)) {
        axios.put(`http://localhost:3000/api/auth/completar/${user.id}`, {
            telefono: datosCliente.telefono,
            direccion: datosCliente.direccion
        }).catch(err => console.log("No se pudo autoguardar perfil"));
    }
    if (datosCliente.metodoPago === 'TARJETA') {
        if (!stripe || !elements) return;
        setProcesandoPago(true);
        try {
            const { data } = await axios.post('http://localhost:3000/api/pagos/intent', { amount: granTotal, userEmail: user.email });
            const result = await stripe.confirmCardPayment(data.clientSecret, {
                payment_method: { card: elements.getElement(CardElement), billing_details: { name: datosCliente.nombre, email: user.email } },
            });
            if (result.error) { toast.error(result.error.message); setProcesandoPago(false); return; } 
            if (result.paymentIntent.status === 'succeeded') pagoExitoso = true;
        } catch (error) { toast.error("Error de pago"); setProcesandoPago(false); return; }
        setProcesandoPago(false);
    }

    const orden = { 
        usuario_id: user.id,
        cliente: { ...datosCliente, coordenadas: ubicacionGPS, referencia_pago: datosCliente.metodoPago === 'YAPE' ? datosCliente.referencia : null }, 
        items: carrito, subtotal: subtotalReal, costo_envio: costoEnvio, esta_pagado: pagoExitoso, total_final: granTotal 
    }
    
    try {
        const res = await axios.post('http://localhost:3000/api/pedidos', orden);
        setPedidoActivo({ id: res.data.pedidoId, estado: 1 });
        setMostrarTracking(true); setMostrarCarrito(false); limpiarCarrito();
    } catch (error) {
        if (error.response?.status === 400) toast.error(error.response.data.message);
        else toast.error("Error al procesar pedido");
    }
  };

  const cancelarMiPedido = async () => {
      if(!confirm("¿Cancelar pedido?")) return;
      try { await axios.patch(`http://localhost:3000/api/pedidos/${pedidoActivo.id}/cancelar`); } catch (error) { toast.error("Error al cancelar"); }
  };

  const productosFiltrados = productos.filter(p => {
      if (busqueda.length > 0) {
          return p.nombre.toLowerCase().includes(busqueda.toLowerCase());
      }
      return categoriaActiva === 'Todos' || p.categoria_nombre === categoriaActiva;
  });
  const categorias = ['Todos', ...new Set(productos.map(p => p.categoria_nombre))];
  const favoritos = productos.filter(p => parseFloat(p.rating) >= 4.5).slice(0, 5);
  const productosDestacados = productos.filter(p => p.es_promocion === 1).slice(0, 5);

  const EstadoStep = ({ num, actual, icon: Icon, label }) => {
      const activo = actual >= num;
      return (
          <div className={`flex flex-col items-center z-10 ${activo ? 'text-green-500' : 'text-gray-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all duration-500 ${activo ? 'bg-green-500 text-gray-900 shadow-[0_0_15px_rgba(34,197,94,0.5)] scale-110' : 'bg-gray-800'}`}>
                  <Icon size={18} strokeWidth={activo ? 3 : 2} />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest">{label}</span>
          </div>
      );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100 font-sans selection:bg-red-600 selection:text-white pb-32">
      {/* NAVBAR */}
      <header className="fixed top-0 w-full z-40 px-2 py-2 transition-all duration-300">
        <div className="max-w-7xl mx-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl px-4 py-3 flex justify-between items-center shadow-2xl">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({top:0, behavior:'smooth'})}>
                <img src="/logo.png" alt="Logo" className="w-10 h-10 object-contain drop-shadow-lg" />
                <div><h1 className="text-xl font-black tracking-tighter leading-none text-white">KING<span className="text-red-600">BURGER</span></h1></div>
                <div className="ml-4 hidden sm:block">
                    {estaAbierto ? (
                        <span className="bg-green-500/20 text-green-500 text-xs font-black px-3 py-1 rounded-full flex items-center gap-1 border border-green-500/20"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> ABIERTO</span>
                    ) : <span className="bg-red-500/20 text-red-500 text-xs font-black px-3 py-1 rounded-full border border-red-500/20">CERRADO</span>}
                </div>
            </div>
            <div className="hidden md:flex flex-1 max-w-md mx-6 relative">
                <Search className="absolute left-3 top-2.5 text-gray-500" size={18}/>
                <input placeholder="¿Qué se te antoja?" className="w-full pl-10 pr-4 py-2 bg-white/10 border-none rounded-full text-sm text-white placeholder-gray-500 focus:ring-1 focus:ring-red-500 transition-all" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
            </div>
            <div className="flex items-center gap-3">
                {user ? (
                    <button onClick={() => setMostrarPerfil(true)} className="hidden md:flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-1.5 pr-4 transition-all group">
                        <div className="bg-gradient-to-br from-red-600 to-orange-600 w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold shadow-lg">{user.nombre.charAt(0).toUpperCase()}</div>
                        <div className="text-right"><p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Mi Cuenta</p><p className="text-xs font-bold text-white leading-none group-hover:text-red-500 transition-colors">{user.nombre.split(' ')[0]}</p></div>
                    </button>
                ) : <button onClick={() => setMostrarLogin(true)} className="text-sm font-bold text-gray-400 hover:text-white hidden md:block transition-colors">Iniciar Sesión</button>}
                <button onClick={() => setMostrarCarrito(true)} className="relative bg-red-600 hover:bg-red-700 text-white p-3 rounded-xl transition-all shadow-[0_0_20px_rgba(220,38,38,0.4)]">
                    <ShoppingCart size={20} strokeWidth={2.5}/>
                    {carrito.length > 0 && <span className="absolute -top-2 -right-2 bg-yellow-400 text-black text-xs font-black rounded-md w-5 h-5 flex items-center justify-center animate-bounce">{carrito.reduce((acc, i) => acc + i.cantidad, 0)}</span>}
                </button>
            </div>
        </div>
      </header>

      {/* HERO SLIDER */}
      <div className="relative h-[500px] bg-[#0a0a0a] overflow-hidden">
          {HERO_SLIDES.map((slide, index) => (
              <div key={slide.id} className={`absolute inset-0 transition-opacity duration-1000 ${index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
                  <div className={`absolute inset-0 bg-gradient-to-r ${slide.bg} opacity-60`}></div>
                  <div className="max-w-7xl mx-auto h-full flex items-center px-4 relative z-20">
                      <div className="max-w-xl space-y-6 animate-slide-in-left">
                          <span className="inline-block px-4 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-yellow-400 font-bold text-xs tracking-widest uppercase">{slide.badge}</span>
                          <h2 className="text-5xl md:text-7xl font-black leading-none text-white">{slide.title}</h2>
                          <p className="text-xl text-gray-300 font-medium">{slide.subtitle}</p>
                          <button onClick={() => document.getElementById('menu').scrollIntoView({behavior: 'smooth'})} className="bg-white text-black px-8 py-4 rounded-full font-black text-lg hover:scale-105 transition-transform shadow-xl mt-4">VER MENÚ</button>
                      </div>
                      <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2">
                           <img src={slide.img} className="w-[500px] drop-shadow-[0_35px_35px_rgba(0,0,0,0.5)] animate-float" />
                      </div>
                  </div>
              </div>
          ))}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-30">
              {HERO_SLIDES.map((_, i) => (<button key={i} onClick={() => setCurrentSlide(i)} className={`w-2 h-2 rounded-full transition-all ${i === currentSlide ? 'bg-white w-8' : 'bg-white/30'}`}/>))}
          </div>
      </div>

      {/* SECCIÓN OFERTAS DEL REY */}
      {productosDestacados.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 py-8 group/section relative">
             <div className="flex items-center gap-2 mb-6">
                  <Flame className="text-red-600" fill="currentColor" size={24}/>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">Ofertas del Rey</h3>
              </div>
              <button 
                  onClick={() => scroll(ofertasRef, 'left')}
                  className="absolute left-0 top-1/2 z-20 bg-black/50 hover:bg-red-600 text-white p-3 rounded-full backdrop-blur-md transition-all -translate-y-1/2 opacity-0 group-hover/section:opacity-100 disabled:opacity-0"
              >
                  <ChevronLeft size={24} />
              </button>
              <button 
                  onClick={() => scroll(ofertasRef, 'right')}
                  className="absolute right-0 top-1/2 z-20 bg-black/50 hover:bg-red-600 text-white p-3 rounded-full backdrop-blur-md transition-all -translate-y-1/2 opacity-0 group-hover/section:opacity-100"
              >
                  <ChevronRight size={24} />
              </button>

              <div  ref={ofertasRef} className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide [&::-webkit-scrollbar]:hidden scroll-smooth" >
                  {productosDestacados.map(prod => (
                      <div key={prod.id} onClick={() => setProductoSeleccionado(prod)} className="min-w-[285px] bg-[#111] rounded-[1.5rem] p-4 cursor-pointer hover:bg-[#181818] transition border border-white/5 group relative flex-shrink-0">
                           <div className="absolute top-3 right-3 bg-yellow-400 text-black text-[10px] font-black px-2 py-1 rounded-full z-10">-{Math.round((1 - prod.precio_promocion/prod.precio)*100)}%</div>
                           <img src={prod.imagen_url} className="w-full h-40 object-cover rounded-2xl mb-4 opacity-90 group-hover:opacity-100 transition"/>
                           <h4 className="font-bold text-white text-lg line-clamp-1">{prod.nombre}</h4>
                           <div className="flex justify-between items-end mt-2">
                               <span className="text-yellow-500 font-bold text-sm flex items-center gap-1"><Star size={12} fill="currentColor"/> {parseFloat(prod.rating || 5).toFixed(1)}</span>
                               <div className="flex flex-col items-end">
                                    <span className="text-xs text-gray-500 line-through font-bold">S/ {parseFloat(prod.precio).toFixed(2)}</span>
                                    <span className="text-red-600 font-black text-xl">S/ {parseFloat(prod.precio_promocion).toFixed(2)}</span>
                               </div>
                           </div>
                      </div>
                  ))}
              </div>
        </div>
      )}

      {/* FAVORITOS DEL REY */}
      {favoritos.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 py-8 border-b border-white/5 group/section relative">
              <div className="flex items-center gap-2 mb-6">
                  <Star className="text-yellow-500" fill="currentColor" size={24}/>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">Favoritos del Rey</h3>
              </div>
              <button  onClick={() => scroll(favoritosRef, 'left')}className="absolute left-0 top-1/2 z-20 bg-black/50 hover:bg-yellow-500 hover:text-black text-white p-3 rounded-full backdrop-blur-md transition-all -translate-y-1/2 opacity-0 group-hover/section:opacity-100" >
                  <ChevronLeft size={24} />
              </button>
              <button  onClick={() => scroll(favoritosRef, 'right')} className="absolute right-0 top-1/2 z-20 bg-black/50 hover:bg-yellow-500 hover:text-black text-white p-3 rounded-full backdrop-blur-md transition-all -translate-y-1/2 opacity-0 group-hover/section:opacity-100" >
                  <ChevronRight size={24} />
              </button>
              <div 
                  ref={favoritosRef}
                  className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide [&::-webkit-scrollbar]:hidden scroll-smooth"
              >
                  {favoritos.map(prod => (
                      <div key={prod.id} onClick={() => setProductoSeleccionado(prod)} className="min-w-[275px] bg-[#111] rounded-[1.5rem] p-4 cursor-pointer hover:bg-[#181818] transition border border-white/5 group relative flex-shrink-0">
                          <img src={prod.imagen_url} className="w-full h-40 object-cover rounded-2xl mb-4 opacity-90 group-hover:opacity-100 transition"/>
                          <h4 className="font-bold text-white text-lg line-clamp-1">{prod.nombre}</h4>
                          <div className="flex justify-between items-end mt-2">
                              <span className="text-yellow-500 font-bold text-sm flex items-center gap-1"><Star size={12} fill="currentColor"/> {parseFloat(prod.rating || 5).toFixed(1)}</span>
                              <div className="flex flex-col items-end">
                                  {prod.es_promocion === 1 && prod.precio_promocion > 0 ? (
                                      <>
                                          <span className="text-xs text-gray-500 line-through">S/ {parseFloat(prod.precio).toFixed(2)}</span>
                                          <span className="text-xl font-black text-white">S/ {parseFloat(prod.precio_promocion).toFixed(2)}</span>
                                      </>
                                  ) : (
                                      <span className="text-xl font-black text-white">S/ {parseFloat(prod.precio).toFixed(2)}</span>
                                  )}
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* === CATEGORÍAS === */}
      <div id="menu" className="sticky top-[80px] z-30 py-6 bg-[#0a0a0a]/95 backdrop-blur-sm border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4">
            <div className="flex gap-4 overflow-x-auto scrollbar-hide">
                {categorias.map(cat => (
                    <button key={cat} onClick={() => setCategoriaActiva(cat)} 
                        className={`px-6 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all border ${
                            categoriaActiva === cat 
                            ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-900/20' 
                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        </div>
      </div>

      {/* GRID PRODUCTOS */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {loading ? [...Array(6)].map((_, i) => <ProductoSkeleton key={i} />) : productosFiltrados.map((prod) => {
                const agotado = prod.stock <= 0;
                return (
                <div key={prod.id} className="group relative cursor-pointer flex flex-col" onClick={() => setProductoSeleccionado(prod)}>
                    <div className={`relative h-64 w-full mb-6 overflow-hidden rounded-[2rem] shadow-2xl border border-white/5 transition-all duration-500 ${agotado ? 'grayscale opacity-60 border-gray-700' : 'group-hover:border-red-600/50 group-hover:shadow-red-900/20'}`}>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10"></div>
                        <img src={prod.imagen_url} alt={prod.nombre} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" />
                        <button disabled={agotado} onClick={(e) => { if(agotado) return; e.stopPropagation(); setProductoSeleccionado(prod); }} className={`absolute bottom-4 right-4 p-4 rounded-full z-20 shadow-xl transition-transform hover:scale-110 active:scale-95 ${agotado ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-white text-black hover:bg-red-600 hover:text-white'}`}>{agotado ? <X size={24} /> : <Plus size={24} strokeWidth={3}/>}</button>
                        {!agotado && prod.es_promocion === 1 && (<div className="absolute top-4 left-4 bg-yellow-400 text-black text-xs font-black px-4 py-1.5 rounded-full z-20 flex items-center gap-1 shadow-lg"><Flame size={12} fill="black"/> PROMO</div>)}
                        {agotado && (<div className="absolute inset-0 flex items-center justify-center z-30 backdrop-blur-sm bg-black/30"><div className="bg-black text-white font-black px-6 py-3 rounded-xl transform -rotate-12 text-sm tracking-[0.2em] border-2 border-white shadow-2xl">AGOTADO</div></div>)}
                        {!agotado && prod.stock < 5 && (<div className="absolute top-4 right-4 bg-red-600/90 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-lg border border-red-400 animate-pulse z-20">¡ÚLTIMOS {prod.stock}!</div>)}
                    </div>
                    <div className="px-4 pb-4 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-3 gap-4">
                            <h3 className={`text-2xl font-black leading-tight transition-colors ${agotado ? 'text-gray-600' : 'text-white group-hover:text-red-500'}`}>{prod.nombre}</h3>
                            <div className="flex flex-col items-end shrink-0">
                                {prod.es_promocion === 1 && prod.precio_promocion > 0 ? (
                                    <><span className="text-xs text-gray-500 line-through font-bold mb-1">S/ {parseFloat(prod.precio).toFixed(2)}</span><span className={`text-xl font-black ${agotado ? 'text-gray-600' : 'text-yellow-400'}`}>S/ {parseFloat(prod.precio_promocion).toFixed(2)}</span></>
                                ) : (
                                    <span className={`text-xl font-black ${agotado ? 'text-gray-600' : 'text-white'}`}>S/ {parseFloat(prod.precio).toFixed(2)}</span>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 mb-4">
                            <div className="flex text-yellow-400">{[...Array(5)].map((_, i) => (<Star key={i} size={12} fill={i < Math.round(prod.rating || 5) ? "currentColor" : "none"} className={i < Math.round(prod.rating || 5) ? "text-yellow-400" : "text-gray-700"} />))}</div>
                            <span className="text-xs text-gray-500 font-medium">{parseFloat(prod.rating || 5).toFixed(1)}</span>
                        </div>
                        <p className="text-gray-400 text-sm leading-relaxed line-clamp-2 font-medium">{prod.descripcion}</p>
                    </div>
                </div>
                );
              })
          }
          {!loading && productosFiltrados.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center animate-fade-in">
                  <div className="bg-white/10 p-6 rounded-full mb-4"><Search size={48} className="text-gray-400"/></div>
                  <h3 className="text-2xl font-black text-white mb-2">No encontramos "{busqueda}"</h3>
                  <p className="text-gray-500">Intenta buscar otra cosa deliciosa.</p>
                  <button onClick={() => setBusqueda('')} className="mt-6 text-red-500 font-bold hover:text-red-400 hover:underline">Ver todo el menú</button>
              </div>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <footer className="bg-[#111] border-t border-white/10 pt-16 pb-32 md:pb-16 mt-12">
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12">
              <div>
                  <div className="flex items-center gap-2 mb-4"><img src="/logo.png" className="w-8 h-8 brightness-0 invert opacity-80" /><h2 className="text-2xl font-black text-white">KING<span className="text-red-600">BURGER</span></h2></div>
                  <p className="text-gray-500 text-sm leading-relaxed">Cocinamos con pasión para entregarte la mejor experiencia culinaria directo a tu puerta. Calidad premium garantizada.</p>
              </div>
              <div>
                  <h3 className="text-white font-bold uppercase tracking-wider mb-6">Enlaces Rápidos</h3>
                  <ul className="space-y-3 text-gray-500 text-sm font-medium"><li className="hover:text-red-500 cursor-pointer transition">Nuestro Menú</li><li className="hover:text-red-500 cursor-pointer transition">Zonas de Reparto</li><li className="hover:text-red-500 cursor-pointer transition">Promociones</li><li className="hover:text-red-500 cursor-pointer transition">Trabaja con nosotros</li></ul>
              </div>
              <div>
                  <h3 className="text-white font-bold uppercase tracking-wider mb-6">Síguenos</h3>
                  <div className="flex gap-4">
                      <div className="bg-white/5 p-3 rounded-lg hover:bg-red-600 hover:text-white cursor-pointer transition text-gray-400"><Instagram size={20}/></div>
                      <div className="bg-white/5 p-3 rounded-lg hover:bg-blue-600 hover:text-white cursor-pointer transition text-gray-400"><Facebook size={20}/></div>
                      <div className="bg-white/5 p-3 rounded-lg hover:bg-sky-500 hover:text-white cursor-pointer transition text-gray-400"><Twitter size={20}/></div>
                  </div>
              </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 mt-12 pt-8 border-t border-white/5 text-center text-xs text-gray-600 font-bold uppercase tracking-widest">© 2025 KingBurger Systems. Todos los derechos reservados.</div>
      </footer>

      {/* MODALES */}
      {mostrarCarrito && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end">
            <div className="bg-white w-full md:w-[480px] h-full flex flex-col shadow-2xl animate-slide-in">
                <div className="p-6 bg-[#0a0a0a] text-white flex justify-between items-center shadow-lg">
                    <h2 className="text-2xl font-black flex items-center gap-2">Tu Pedido <span className="text-yellow-400 text-xs bg-white/10 px-2 py-1 rounded-lg">{carrito.length} items</span></h2>
                    <button onClick={() => setMostrarCarrito(false)} className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition"><X size={20}/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                    {carrito.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-gray-300"><ShoppingCart size={64} className="mb-4 opacity-20"/><p className="font-bold text-gray-400">Tu carrito está vacío</p></div>
                    ) : (
                        carrito.map((item, i) => (
                            <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex gap-4 relative">
                                <img src={item.imagen_url} className="w-20 h-20 rounded-xl object-cover bg-gray-200"/>
                                <div className="flex-1">
                                    <h4 className="font-bold text-gray-900 leading-tight mb-1">{item.nombre}</h4>
                                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">Cant: {item.cantidad}</p>
                                    <span className="font-black text-lg text-red-600">S/ {item.subtotal.toFixed(2)}</span>
                                </div>
                                <button onClick={() => eliminarDelCarrito(item.id)} className="absolute top-4 right-4 text-gray-300 hover:text-red-500"><X size={18}/></button>
                            </div>
                        ))
                    )}
                </div>
                {carrito.length > 0 && (
                    <div className="p-8 bg-white border-t border-gray-100 z-20 shadow-[0_-10px_60px_rgba(0,0,0,0.1)]">
                        <div className="mb-6">
                            <div className="flex gap-2">
                                <input placeholder="Código de cupón" className="flex-1 bg-gray-100 text-black border-none rounded-xl p-3 text-sm font-bold uppercase placeholder-gray-400 focus:ring-2 focus:ring-black outline-none" value={cuponInput} onChange={e => setCuponInput(e.target.value.toUpperCase())} disabled={!!descuentoAplicado} />
                                {descuentoAplicado ? (
                                    <button onClick={() => {setDescuentoAplicado(null); setCuponInput('');}} className="bg-red-100 text-red-600 p-3 rounded-xl font-bold hover:bg-red-200 transition"><X size={18}/></button>
                                ) : (
                                    <button onClick={aplicarCupon} className="bg-black text-white px-4 rounded-xl font-bold text-sm hover:bg-gray-800 transition">APLICAR</button>
                                )}
                            </div>
                            {descuentoAplicado && <p className="text-xs text-green-600 font-black mt-2 flex items-center gap-1"><CheckCircle size={12}/> Cupón {descuentoAplicado.codigo} aplicado (-S/ {montoDescuento.toFixed(2)})</p>}
                        </div>
                        <div className="space-y-2 mb-6 pb-6 border-b border-gray-100 text-sm">
                            <div className="flex justify-between text-gray-500 font-medium"><span>Subtotal</span><span>S/ {subtotalReal.toFixed(2)}</span></div>
                            {descuentoAplicado && <div className="flex justify-between text-green-600 font-bold animate-pulse"><span>Descuento ({descuentoAplicado.descuento_porcentaje}%)</span><span>- S/ {montoDescuento.toFixed(2)}</span></div>}
                            <div className="flex justify-between text-gray-500 font-medium"><span>Costo de Envío</span><span className="text-gray-900 font-bold">S/ {costoEnvio.toFixed(2)}</span></div>
                        </div>
                        <div className="flex justify-between items-center mb-8">
                            <span className="text-gray-900 font-bold text-xl">Total a Pagar</span>
                            <span className="text-4xl font-black text-gray-900">S/ {granTotal.toFixed(2)}</span>
                        </div>
                        <form onSubmit={enviarPedido} className="space-y-4">
                             <div className="relative">
                                <MapPin className="absolute left-4 top-4 text-gray-400" size={18}/>
                                <input required placeholder="Dirección de entrega" value={datosCliente.direccion || ''} className={`w-full pl-12 p-4 bg-gray-50 text-gray-900 border-none rounded-2xl font-medium focus:ring-2 transition-all outline-none ${ubicacionGPS ? 'focus:ring-green-400 bg-green-50 text-green-800' : 'focus:ring-black'}`} onChange={e => setDatosCliente({...datosCliente, direccion: e.target.value})}/>
                                {ubicacionGPS ? <button type="button" onClick={() => setUbicacionGPS(null)} className="absolute right-4 top-4 text-red-500"><X size={20}/></button> : <button type="button" onClick={obtenerUbicacion} className="absolute right-4 top-4 text-gray-400 hover:text-black"><LocateFixed size={20}/></button>}
                                {user?.direccion && datosCliente.direccion === user.direccion && (<span className="text-[10px] text-green-600 font-bold ml-4 flex items-center gap-1 mt-1"><CheckCircle size={10}/> Usando tu dirección guardada</span>)}
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="relative">
                                    <input required name="nombre" placeholder="Tu Nombre" className="w-full p-4 bg-gray-50 text-gray-900 border-none rounded-2xl font-medium focus:ring-2 focus:ring-black outline-none" value={datosCliente.nombre || ''} onChange={handleInputChange}/>
                                    {user && <div className="absolute right-2 top-4 w-2 h-2 bg-green-500 rounded-full" title="Verificado"></div>}
                                </div>
                                <input required name="telefono" type="tel" placeholder="Teléfono" className="p-4 bg-gray-50 text-gray-900 border-none rounded-2xl font-medium focus:ring-2 focus:ring-black outline-none" value={datosCliente.telefono || ''} onChange={handleInputChange}/>
                            </div>
                            <select className="w-full p-4 bg-gray-50 text-gray-900 border-none rounded-2xl font-bold focus:ring-2 focus:ring-black outline-none" onChange={e => setDatosCliente({...datosCliente, metodoPago: e.target.value})}>
                                <option value="EFECTIVO">Pago Efectivo</option>
                                <option value="YAPE">Yape / Plin</option>
                                <option value="TARJETA">Tarjeta (Débito/Crédito)</option>
                            </select>
                            {datosCliente.metodoPago === 'YAPE' && (
                                <div className="bg-[#742284] p-4 rounded-2xl text-center text-white shadow-lg animate-fade-in">
                                    <p className="text-xs font-bold opacity-80 uppercase mb-1">Yapear a KingBurger SAC</p>
                                    <p className="text-2xl font-black tracking-widest mb-3">900 123 456</p>
                                    <input required name="referencia" value={datosCliente.referencia || ''} placeholder="# Operación (8 dígitos)" className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-center font-bold text-white placeholder-white/50 outline-none" onChange={handleInputChange} maxLength={8}/>
                                </div>
                            )}
                            {datosCliente.metodoPago === 'EFECTIVO' && (
                                <div>
                                    <input name="montoPago" placeholder={`Monto (Mínimo S/ ${granTotal.toFixed(2)})`} className={`w-full p-4 bg-yellow-50 text-yellow-900 border-none rounded-2xl font-bold placeholder-yellow-600 focus:ring-2 focus:ring-yellow-400 outline-none ${datosCliente.montoPago && parseFloat(datosCliente.montoPago) < granTotal ? 'ring-2 ring-red-500 bg-red-50 text-red-900' : ''}`} onChange={handleInputChange}/>
                                    {datosCliente.montoPago && parseFloat(datosCliente.montoPago) < granTotal && (<p className="text-xs text-red-500 font-bold mt-1 ml-2">⚠️ Falta S/ {(granTotal - parseFloat(datosCliente.montoPago)).toFixed(2)}</p>)}
                                </div>
                            )}
                            {datosCliente.metodoPago === 'TARJETA' && (
                                <div className="bg-gray-100 p-4 rounded-2xl border border-gray-200 animate-fade-in">
                                    <div className="flex items-center gap-2 mb-3 text-gray-500 font-bold text-xs uppercase"><CreditCard size={16}/> Ingresa los datos de tu tarjeta</div>
                                    <div className="p-4 bg-white border border-gray-300 rounded-xl shadow-inner">
                                        <CardElement options={{ style: { base: { fontSize: '16px', color: '#111', '::placeholder': { color: '#aab7c4' } }, invalid: { color: '#ef4444' } } }}/>
                                    </div>
                                    <p className="text-[10px] text-gray-400 mt-2 text-center flex items-center justify-center gap-1">🔒 Pagos encriptados por Stripe Inc.</p>
                                </div>
                            )}
                            {estaAbierto ? (
                                <button type="submit" disabled={procesandoPago} className={`w-full text-white py-5 rounded-2xl font-black text-xl transition-all shadow-xl shadow-red-600/20 mt-2 ${procesandoPago ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'}`}>
                                    {procesandoPago ? 'PROCESANDO PAGO...' : 'CONFIRMAR PEDIDO'}
                                </button>
                            ) : (
                                <div className="bg-red-50 border border-red-100 p-4 rounded-xl text-center text-red-600 font-bold mt-4">Lo sentimos, el restaurante está cerrado.<br/><span className="text-xs font-normal text-gray-500">Horario de atención: 10:00 AM - 12:00 PM</span></div>
                            )}
                        </form>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* MODAL LOGIN */}
      {mostrarLogin && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-[#1a1a1a] w-full max-w-md rounded-[2rem] shadow-2xl border border-white/10 overflow-hidden relative">
                <button onClick={() => setMostrarLogin(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X/></button>
                <div className="p-8 text-center">
                    <img src="/logo.png" className="w-16 h-16 mx-auto mb-4 brightness-0 invert"/>
                    <h2 className="text-2xl font-black text-white mb-1">{esRegistro ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h2>
                    <p className="text-gray-400 text-sm">Para procesar tu pedido necesitamos identificarte.</p>
                </div>
                <div className="px-8 pb-4 space-y-3">
                    <button type="button" onClick={handleGoogleLogin} className="w-full bg-white text-gray-700 font-bold py-3 rounded-xl border-2 border-gray-200 hover:bg-gray-50 transition-all flex items-center justify-center gap-3"><img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6" alt="Google"/> Continuar con Google</button>
                    <div className="flex items-center gap-4 py-2"><div className="h-px bg-white/20 flex-1"></div><span className="text-gray-500 text-xs font-bold uppercase">O usa tu correo</span><div className="h-px bg-white/20 flex-1"></div></div>
                </div>
                <form onSubmit={handleAuth} className="p-8 pt-0 space-y-4">
                    {esRegistro && (
                        <div className="space-y-3 animate-fade-in">
                             <div className="relative">
                                <UserIcon className="absolute left-4 top-3.5 text-gray-500" size={18}/>
                                <input required placeholder="Nombre Completo" className="w-full pl-12 p-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-red-600 outline-none" onChange={e => setFormAuth({...formAuth, nombre: e.target.value})} />
                            </div>
                            <div className="relative">
                                <PhoneIcon className="absolute left-4 top-3.5 text-gray-500" size={18}/>
                                <input required placeholder="Celular" className="w-full pl-12 p-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-red-600 outline-none" onChange={e => setFormAuth({...formAuth, telefono: e.target.value})} />
                            </div>
                        </div>
                    )}
                    <div className="relative">
                        <MailIcon className="absolute left-4 top-3.5 text-gray-500" size={18}/>
                        <input type="email" required placeholder="Correo Electrónico" className="w-full pl-12 p-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-red-600 outline-none" onChange={e => setFormAuth({...formAuth, email: e.target.value})} />
                    </div>
                    <div className="relative">
                        <LockIcon className="absolute left-4 top-3.5 text-gray-500" size={18}/>
                        <input type="password" required placeholder="Contraseña" className="w-full pl-12 p-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-red-600 outline-none" onChange={e => setFormAuth({...formAuth, password: e.target.value})} />
                    </div>
                    <button type="submit" className="w-full bg-red-600 text-white font-black py-4 rounded-xl hover:bg-red-500 transition-all shadow-lg shadow-red-900/20 mt-4">{esRegistro ? 'REGISTRARME' : 'INICIAR SESIÓN'}</button>
                </form>
                <div className="bg-black/30 p-4 text-center border-t border-white/5">
                    <p className="text-sm text-gray-400">{esRegistro ? '¿Ya tienes cuenta?' : '¿Eres nuevo aquí?'} <button onClick={() => setEsRegistro(!esRegistro)} className="ml-2 text-white font-bold hover:underline">{esRegistro ? 'Inicia Sesión' : 'Regístrate Gratis'}</button></p>
                </div>
            </div>
        </div>
      )}

      {/* MODAL PERFIL */}
      {mostrarPerfil && user && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[70] flex justify-end animate-fade-in">
            <div className="absolute inset-0" onClick={() => setMostrarPerfil(false)}></div>
            <div className="bg-[#111] w-full md:w-[450px] h-full relative shadow-2xl border-l border-white/10 flex flex-col animate-slide-in">
                <div className="p-8 border-b border-white/10 flex justify-between items-start bg-gradient-to-b from-white/5 to-transparent">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-yellow-500 flex items-center justify-center text-4xl font-black text-white shadow-xl ring-4 ring-white/5">{user.nombre.charAt(0).toUpperCase()}</div>
                        <div><h2 className="text-2xl font-black text-white">{user.nombre}</h2><p className="text-gray-400 text-sm flex items-center gap-1"><MailIcon size={12}/> {user.email}</p></div>
                    </div>
                    <button onClick={() => setMostrarPerfil(false)} className="bg-white/10 p-2 rounded-full hover:bg-white/20 text-white transition"><X size={20}/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    <section>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                                <UserIcon size={14}/> Mis Datos
                            </h3>
                            {!isEditingProfile ? (
                                <button onClick={() => setIsEditingProfile(true)} className="text-xs text-yellow-500 font-bold hover:underline">
                                    EDITAR
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <button onClick={() => setIsEditingProfile(false)} className="text-xs text-gray-500 font-bold hover:text-white">CANCELAR</button>
                                    <button onClick={actualizarPerfil} className="text-xs text-green-500 font-bold hover:text-green-400">GUARDAR</button>
                                </div>
                            )}
                        </div>
                        <div className={`rounded-2xl p-4 border transition-all ${isEditingProfile ? 'bg-white/10 border-yellow-500/30' : 'bg-white/5 border-white/5'}`}>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                    <span className="text-gray-400 text-sm w-24">Teléfono</span>
                                    {isEditingProfile ? (
                                        <input 
                                            autoFocus
                                            value={tempProfileData.telefono}
                                            onChange={(e) => setTempProfileData({...tempProfileData, telefono: e.target.value})}
                                            className="bg-transparent text-white text-right font-medium focus:outline-none border-b border-yellow-500 w-full"
                                            placeholder="999 999 999"
                                        />
                                    ) : (
                                        <span className={`font-medium ${user.telefono ? 'text-white' : 'text-gray-600 italic'}`}>
                                            {user.telefono || "Sin registrar"}
                                        </span>
                                    )}
                                </div>
                                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                    <span className="text-gray-400 text-sm w-24">Dirección</span>
                                    {isEditingProfile ? (
                                        <input 
                                            value={tempProfileData.direccion}
                                            onChange={(e) => setTempProfileData({...tempProfileData, direccion: e.target.value})}
                                            className="bg-transparent text-white text-right font-medium focus:outline-none border-b border-yellow-500 w-full"
                                            placeholder="Av. Ejemplo 123"
                                        />
                                    ) : (
                                        <span className={`font-medium truncate max-w-[200px] ${user.direccion ? 'text-white' : 'text-gray-600 italic'}`}>
                                            {user.direccion || "Sin registrar"}
                                        </span>
                                    )}
                                </div>

                                {/* CAMPO ROL (NO EDITABLE) */}
                                <div className="flex justify-between items-center pt-1">
                                    <span className="text-gray-400 text-sm">Nivel</span>
                                    <span className="bg-red-500/20 text-red-400 text-xs px-2 py-1 rounded font-bold uppercase">Cliente VIP</span>
                                </div>
                            </div>
                        </div>
                    </section>
                    <section>
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2"><List size={14}/> Historial de Pedidos</h3>
                        <div className="space-y-3">
                            {historial.length === 0 ? (
                                <div className="text-center py-8 text-gray-500 bg-white/5 rounded-2xl border border-white/5 border-dashed"><p>Aún no tienes pedidos.</p></div>
                            ) : (
                                historial.map(p => (
                                    <div key={p.id} className="bg-white/5 p-4 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                                        <div className="flex justify-between mb-2">
                                            <span className="font-bold text-white">Pedido #{p.id}</span>
                                            <span className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${p.estado_id === 5 ? 'bg-green-500/20 text-green-400' : p.estado_id === 6 ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{p.estado_id === 5 ? 'Entregado' : p.estado_id === 6 ? 'Cancelado' : 'En Proceso'}</span>
                                        </div>
                                        <div className="flex justify-between text-sm"><span className="text-gray-400">{new Date(p.fecha_creacion).toLocaleDateString()}</span><span className="text-white font-bold">S/ {p.total}</span></div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>
                <div className="p-6 border-t border-white/10 bg-[#0a0a0a]">
                    <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 bg-red-900/30 text-red-500 border border-red-900/50 py-4 rounded-xl font-bold hover:bg-red-600 hover:text-white transition-all"><LogOut size={20}/> CERRAR SESIÓN</button>
                    <p className="text-center text-[10px] text-gray-600 mt-4 font-mono">KingBurger App v1.0.2</p>
                </div>
            </div>
        </div>
      )}

      {/* MODAL COMPLETAR PERFIL */}
      {mostrarCompletarPerfil && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[80] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-[#1a1a1a] w-full max-w-md rounded-[2.5rem] shadow-2xl border border-yellow-500/30 overflow-hidden relative">
                <div className="p-8 text-center">
                    <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(234,179,8,0.4)] animate-bounce-slow"><PhoneIcon size={30} className="text-black"/></div>
                    <h2 className="text-2xl font-black text-white mb-2">¡Un último paso!</h2>
                    <p className="text-gray-400 text-sm">Necesitamos tu número para que el repartidor pueda contactarte.</p>
                </div>
                <form onSubmit={guardarDatosFaltantes} className="p-8 pt-0 space-y-4">
                    <div className="relative">
                        <PhoneIcon className="absolute left-4 top-4 text-yellow-500" size={20}/>
                        <input required type="tel" placeholder="Número de Celular" className="w-full pl-12 p-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:border-yellow-500 focus:bg-white/10 transition-all outline-none text-lg font-bold tracking-wider" onChange={e => setDatosFaltantes({...datosFaltantes, telefono: e.target.value})} />
                    </div>
                    <div className="relative">
                        <MapPin className="absolute left-4 top-4 text-gray-500" size={20}/>
                        <input placeholder="Dirección (Opcional, se guarda para después)" className="w-full pl-12 p-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:border-white/30 outline-none" onChange={e => setDatosFaltantes({...datosFaltantes, direccion: e.target.value})} />
                    </div>
                    <button type="submit" className="w-full bg-yellow-500 text-black font-black py-4 rounded-2xl hover:bg-yellow-400 transition-all shadow-lg shadow-yellow-500/20 mt-2 text-lg">GUARDAR Y CONTINUAR</button>
                </form>
            </div>
        </div>
      )}

      {/* MODAL NOTAS */}
      {productoSeleccionado && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
              <div className="bg-[#111] rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl border border-white/10 animate-scale-in">
                  <div className="h-64 relative">
                      <img src={productoSeleccionado.imagen_url} className="w-full h-full object-cover"/>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111] to-transparent"></div>
                      <button onClick={() => setProductoSeleccionado(null)} className="absolute top-5 right-5 bg-black/50 text-white p-2 rounded-full hover:bg-white hover:text-black transition"><X size={20}/></button>
                  </div>
                  <div className="p-8 -mt-12 relative z-10">
                      <div className="flex justify-between items-start mb-2">
                          <h3 className="text-3xl font-black text-white leading-none w-3/4">{productoSeleccionado.nombre}</h3>
                          <span className="text-2xl font-black text-yellow-400">S/ {parseFloat(productoSeleccionado.es_promocion === 1 && productoSeleccionado.precio_promocion > 0 ? productoSeleccionado.precio_promocion : productoSeleccionado.precio).toFixed(2)}</span>
                      </div>
                      <p className="text-gray-400 text-sm mb-6">{productoSeleccionado.descripcion}</p>
                      <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Personaliza tu pedido</label>
                      <textarea className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white placeholder-gray-600 focus:ring-2 focus:ring-red-600 outline-none resize-none mb-6" rows="2" placeholder="Ej: Sin mayonesa, extra picante..." value={notaProducto} onChange={e => setNotaProducto(e.target.value)}></textarea>
                      {productoSeleccionado.categoria_id !== 2 && (
                        <div className="mb-6">
                            <p className="text-xs font-bold text-gray-500 uppercase mb-3">Combina perfecto con:</p>
                            <div className="flex gap-3 overflow-x-auto pb-2">
                                {productos.filter(p => p.categoria_id === 2).slice(0, 3).map(bebida => (
                                    <div key={bebida.id} onClick={() => setProductoSeleccionado(bebida)} className="min-w-[100px] bg-white/5 border border-white/10 rounded-xl p-2 cursor-pointer hover:bg-white/10 transition">
                                        <img src={bebida.imagen_url} className="w-12 h-12 object-cover rounded-lg mx-auto mb-2"/>
                                        <p className="text-[10px] text-center text-gray-300 line-clamp-1">{bebida.nombre}</p>
                                        <p className="text-xs text-center font-bold text-yellow-400">S/ {bebida.precio}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                      )}
                      <button onClick={agregarConNota} className="w-full bg-red-600 text-white py-4 rounded-2xl font-black text-lg hover:bg-red-500 transition-colors shadow-[0_0_30px_rgba(220,38,38,0.4)]">AGREGAR AL CARRITO</button>
                  </div>
              </div>
          </div>
      )}

      {/* MODAL TRACKING */}
      {mostrarTracking && pedidoActivo && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 flex items-center justify-center p-6 animate-fade-in">
              <div className="w-full max-w-lg relative bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/10 shadow-2xl">
                  <button onClick={() => setMostrarTracking(false)} className="absolute top-6 right-6 bg-white/10 text-white p-2 rounded-full hover:bg-white/20"><X/></button>
                  <h2 className="text-3xl font-black text-center text-white mb-10">Tu Pedido <span className="text-red-600">#{pedidoActivo.id}</span></h2>
                  <div className="relative flex justify-between items-center px-2 mb-12">
                       <div className="absolute top-5 left-4 right-4 h-1 bg-white/10 -z-10"></div>
                       <div className="absolute top-5 left-4 h-1 bg-green-500 -z-10 transition-all duration-1000 shadow-[0_0_10px_#22c55e]" style={{width: `${(pedidoActivo.estado - 1) * 25}%`}}></div>
                       <EstadoStep num={1} actual={pedidoActivo.estado} icon={Clock} label="Enviado" />
                       <EstadoStep num={2} actual={pedidoActivo.estado} icon={Flame} label="Cocina" />
                       <EstadoStep num={3} actual={pedidoActivo.estado} icon={CheckCircle} label="Listo" />
                       <EstadoStep num={4} actual={pedidoActivo.estado} icon={Bike} label="Camino" />
                       <EstadoStep num={5} actual={pedidoActivo.estado} icon={Navigation} label="Llegó" />
                  </div>
                  <div className="text-center">
                      <p className="text-xl font-bold text-white mb-2">
                          {pedidoActivo.estado === 1 && "Orden recibida en restaurante"}
                          {pedidoActivo.estado === 2 && "El fuego está encendido"}
                          {pedidoActivo.estado === 3 && "Tu pedido está empaquetado"}
                          {pedidoActivo.estado === 4 && "El motorizado está cerca"}
                          {pedidoActivo.estado === 5 && "¡A comer! Gracias por preferirnos"}
                      </p>
                      {pedidoActivo.estado === 5 && <button onClick={() => {setPedidoActivo(null); localStorage.removeItem('pedidoActivo'); setMostrarTracking(false);}} className="mt-6 bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition">Pedir de nuevo</button>}
                  </div>
                  {pedidoActivo.estado === 1 && (
                        <button onClick={cancelarMiPedido} className="mt-4 w-full text-red-500 font-bold text-sm hover:bg-red-50 py-2 rounded-xl transition border border-transparent hover:border-red-100">
                            Cancelar Pedido
                        </button>
                    )}
              </div>
          </div>
      )}

      {!mostrarTracking && pedidoActivo && (
            <button 
                onClick={() => setMostrarTracking(true)}
                className="fixed bottom-6 right-6 z-40 flex items-center gap-3 bg-[#1a1a1a] border border-green-500/50 text-white px-6 py-4 rounded-full shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:scale-105 transition-all animate-bounce-slow"
            >
                <div className="relative">
                    {/* Icono dinámico según estado */}
                    {pedidoActivo.estado === 1 && <Clock className="text-green-400" />}
                    {pedidoActivo.estado === 2 && <Flame className="text-orange-500" />}
                    {pedidoActivo.estado === 3 && <CheckCircle className="text-green-500" />}
                    {pedidoActivo.estado === 4 && <Bike className="text-blue-400" />}
                    {pedidoActivo.estado === 5 && <Navigation className="text-red-500" />}
                    
                    {/* Punto indicador de "En vivo" */}
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                </div>
                
                <div className="text-left">
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tu pedido #{pedidoActivo.id}</p>
                    <p className="font-bold text-sm leading-none">
                        {pedidoActivo.estado === 1 && "Enviado"}
                        {pedidoActivo.estado === 2 && "Cocinando"}
                        {pedidoActivo.estado === 3 && "Listo"}
                        {pedidoActivo.estado === 4 && "En camino"}
                        {pedidoActivo.estado === 5 && "Llegó"}
                    </p>
                </div>
            </button>
        )}

      {/* MODAL DE CALIFICACIÓN */}
      {mostrarCalificacion && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[90] flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-[#1a1a1a] w-full max-w-sm rounded-[2.5rem] p-8 text-center shadow-2xl border border-yellow-500/20 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-yellow-500 to-red-500"></div>
                  
                  <div className="mb-6">
                      <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce-slow">
                          <img src="/logo.png" className="w-10 h-10 brightness-0 invert"/>
                      </div>
                      <h2 className="text-2xl font-black text-white mb-2">¡Pedido Entregado!</h2>
                      <p className="text-gray-400 text-sm">¿Qué tal estuvo la comida?</p>
                  </div>

                  <div className="flex justify-center gap-2 mb-8">
                      {[1, 2, 3, 4, 5].map((star) => (
                          <button 
                              key={star}
                              onMouseEnter={() => setEstrellasSeleccionadas(star)}
                              onClick={() => setEstrellasSeleccionadas(star)}
                              className="transition-transform hover:scale-125 focus:outline-none"
                          >
                              <Star 
                                  size={32} 
                                  weight="fill"
                                  className={`transition-colors ${star <= estrellasSeleccionadas ? 'text-yellow-400 fill-yellow-400' : 'text-gray-700'}`} 
                                  fill={star <= estrellasSeleccionadas ? "currentColor" : "none"}
                              />
                          </button>
                      ))}
                  </div>

                  <button 
                      onClick={enviarCalificacion}
                      disabled={estrellasSeleccionadas === 0}
                      className={`w-full py-4 rounded-2xl font-black text-lg transition-all shadow-lg ${estrellasSeleccionadas > 0 ? 'bg-yellow-400 text-black hover:bg-yellow-300 hover:scale-[1.02]' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}
                  >
                      ENVIAR OPINIÓN
                  </button>
                  
                  <button onClick={() => {setMostrarCalificacion(false); setPedidoActivo(null); localStorage.removeItem('pedidoActivo');}} className="mt-4 text-xs text-gray-500 font-bold hover:text-white">
                      Omitir por ahora
                  </button>
              </div>
          </div>
      )}

      {/* MODAL DE COBERTURA*/}
      {modalCobertura && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white w-full max-w-md rounded-[2rem] p-8 text-center shadow-2xl relative overflow-hidden">
                  <button onClick={() => setModalCobertura(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X/></button>
                  
                  <div className="mb-6">
                      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce-slow">
                          <MapPin size={40} className="text-red-600"/>
                      </div>
                      <h2 className="text-2xl font-black text-gray-900 mb-2">¿Dónde te encuentras?</h2>
                      <p className="text-gray-500 text-sm">Necesitamos saber tu ubicación para verificar si tenemos cobertura en tu zona.</p>
                  </div>

                  <div className="space-y-4">
                      {ubicacionGPS ? (
                          <div className="bg-green-50 border border-green-200 p-4 rounded-xl flex items-center gap-3 text-left">
                              <CheckCircle className="text-green-600 shrink-0" size={24}/>
                              <div>
                                  <p className="font-bold text-green-800 text-sm">Ubicación Detectada</p>
                                  <p className="text-xs text-green-600">Coordenadas listas para validar.</p>
                              </div>
                          </div>
                      ) : (
                          <button 
                              onClick={obtenerUbicacion}
                              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition"
                          >
                              <LocateFixed size={20}/> USAR MI UBICACIÓN ACTUAL
                          </button>
                      )}

                      <button 
                          onClick={validarCobertura}
                          disabled={!ubicacionGPS}
                          className={`w-full py-4 rounded-xl font-black text-lg transition-all shadow-lg ${ubicacionGPS ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                      >
                          CONFIRMAR COBERTURA
                      </button>
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-gray-100">
                      <p className="text-xs text-gray-400">
                          * Nuestro radio de entrega es de <b>{RADIO_MAXIMO_KM} km</b> desde la Plaza Principal.
                      </p>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default ClienteMenu;//Tiene 895