import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Bike, MapPin, Phone, DollarSign, CheckCircle, Navigation, Package,LogOut, Clock, ShieldCheck, Wallet } from 'lucide-react';

const socket = io('http://localhost:3000');

const Delivery = () => {
  const { user, logout } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [gananciaDia, setGananciaDia] = useState(0);
  const navigate = useNavigate();

  // Función dedicada a cargar la ganancia real
  const cargarGanancia = async () => {
      if (!user) return;
      try {
          // Usamos el ID del usuario logueado (el repartidor)
          const res = await axios.get(`http://localhost:3000/api/pedidos/ganancia-dia/${user.id}`);
          setGananciaDia(Number(res.data.total));
      } catch (error) { console.error(error); }
  };

  const cargarPedidos = async () => {
    try {
        const res = await axios.get('http://localhost:3000/api/pedidos/delivery');
        setPedidos(res.data);
    } catch (error) { console.error(error); }
  };

  useEffect(() => {
    cargarPedidos();
    cargarGanancia();
    socket.on('pedido_listo_delivery', () => { cargarPedidos(); }); // Sonido de notificación aquí sería ideal
    socket.on('pedido_entregado', () => {
        cargarPedidos();
        cargarGanancia(); 
    });
    return () => { socket.off('pedido_listo_delivery'); socket.off('pedido_entregado'); };
  }, [user]);

  const iniciarRuta = async (id) => {
    if(!confirm("¿Recogiste el pedido? Iniciar viaje.")) return;
    await axios.patch(`http://localhost:3000/api/pedidos/${id}/en-camino`);
    cargarPedidos();
  };

  const finalizarEntrega = async (id, tipoPago) => {
    const mensaje = tipoPago === 'CONTRAENTREGA_EFECTIVO' 
        ? "¿Cobraste el dinero y entregaste el pedido?" 
        : "¿Pedido entregado conforme?";
    
    if(!confirm(mensaje)) return;
    
    await axios.patch(`http://localhost:3000/api/pedidos/${id}/entregado`);
    cargarPedidos(); // Se limpia de la lista
    cargarGanancia();
  };

  const handleLogout = () => {
      if(confirm("¿Terminar turno y salir?")) {
          logout();
          navigate('/sistema');
      }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] font-sans text-gray-100 pb-24">
      
      {/* === HEADER CORPORATIVO === */}
      <header className="bg-[#111] border-b border-white/10 sticky top-0 z-30 shadow-2xl">
        <div className="p-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
                <div className="bg-yellow-500 p-2 rounded-xl shadow-[0_0_15px_rgba(234,179,8,0.4)]">
                    <img src="/logo.png" className="w-8 h-8 object-contain brightness-0 invert-0" alt="Logo"/>
                </div>
                <div>
                    <h1 className="text-lg font-black tracking-tighter leading-none">KING<span className="text-red-600">LOGISTICS</span></h1>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> En línea
                    </span>
                </div>
            </div>
            
             <div className="flex items-center gap-3">
                {/* WIDGET GANANCIAS */}
                <div className="bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl text-right">
                    <p className="text-[8px] text-gray-400 uppercase font-bold">Ganancia Hoy</p>
                    <p className="text-lg font-black text-green-400 leading-none">S/ {gananciaDia.toFixed(2)}</p>
                </div>

                {/* BOTÓN SALIR (NUEVO) */}
                <button 
                    onClick={handleLogout}
                    className="bg-red-500/10 text-red-500 p-2 rounded-xl hover:bg-red-600 hover:text-white transition border border-red-500/20"
                >
                    <LogOut size={20}/>
                </button>
            </div>
        </div>
      </header>

      {/* === LISTA DE TAREAS === */}
      <div className="p-4 space-y-6 max-w-xl mx-auto">
        
        {pedidos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-30 text-center">
                <div className="bg-white/5 p-6 rounded-full mb-4">
                    <Bike size={64} />
                </div>
                <h2 className="text-xl font-bold">No hay pedidos activos</h2>
                <p className="text-sm">Relájate, te avisaremos cuando salga uno.</p>
            </div>
        ) : (
            pedidos.map((p) => {
                // Lógica visual de estado
                const esEnRuta = p.estado_id === 4;
                const esEfectivo = p.tipo_pago === 'CONTRAENTREGA_EFECTIVO';
                const estaPagado = p.esta_pagado === 1;

                return (
                <div key={p.id} className={`relative bg-[#161616] rounded-[1.5rem] border overflow-hidden shadow-2xl transition-all ${esEnRuta ? 'border-green-500/50 shadow-green-900/10' : 'border-blue-500/50 shadow-blue-900/10'}`}>
                    
                    {/* CABECERA DE ESTADO */}
                    <div className={`px-5 py-3 flex justify-between items-center ${esEnRuta ? 'bg-green-500/10' : 'bg-blue-600/10'}`}>
                        <div className="flex items-center gap-2">
                            <div className={`p-1.5 rounded-full ${esEnRuta ? 'bg-green-500 text-black' : 'bg-blue-500 text-white'}`}>
                                {esEnRuta ? <Bike size={16} strokeWidth={3}/> : <Package size={16} strokeWidth={3}/>}
                            </div>
                            <span className={`text-xs font-black uppercase tracking-wider ${esEnRuta ? 'text-green-400' : 'text-blue-400'}`}>
                                {esEnRuta ? 'EN RUTA DE ENTREGA' : 'LISTO PARA RECOGER'}
                            </span>
                        </div>
                        <span className="text-xl font-black text-white">#{p.id}</span>
                    </div>

                    <div className="p-5 space-y-5">
                        
                        {/* INFO CLIENTE & MAPA */}
                        <div className="flex gap-4">
                            <div className="mt-1">
                                <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center text-gray-400 border border-gray-700">
                                    <MapPin size={20}/>
                                </div>
                            </div>
                            <div className="flex-1">
                                <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Entregar en:</p>
                                <p className="text-lg font-bold text-white leading-tight mb-2">{p.direccion_entrega}</p>
                                
                                {/* BOTONES DE MAPA */}
                                <div className="flex gap-2 flex-wrap">
                                    {p.coordenadas_gps && (
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${p.coordenadas_gps.replace(/\s/g, '')}`} target="_blank" rel="noreferrer" 
                                            className="flex items-center gap-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 px-3 py-2 rounded-lg text-xs font-bold border border-blue-500/30 transition">
                                            <Navigation size={14}/> GPS EXACTO
                                        </a>
                                    )}
                                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.direccion_entrega)}`} target="_blank" rel="noreferrer" 
                                        className="flex items-center gap-1 bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-2 rounded-lg text-xs font-bold border border-gray-700 transition">
                                        <MapPin size={14}/> VER EN MAPA
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="h-px bg-white/5"></div>

                        {/* INFO CONTACTO */}
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center text-gray-400 border border-gray-700">
                                    <ShieldCheck size={20}/>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-gray-500 uppercase">Cliente</p>
                                    <p className="text-sm font-bold text-white">{p.nombre_cliente || p.nombre_contacto}</p>
                                </div>
                            </div>
                            <a href={`tel:${p.telefono_contacto}`} className="bg-white text-black p-3 rounded-full hover:scale-110 transition shadow-lg">
                                <Phone size={20} fill="black" className="text-black"/>
                            </a>
                        </div>

                        {/* TARJETA DE COBRO (CRÍTICO) */}
                        <div className={`p-4 rounded-xl border flex justify-between items-center ${
                            estaPagado 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : esEfectivo 
                                ? 'bg-red-500/10 border-red-500/50 animate-pulse-slow' 
                                : 'bg-purple-500/10 border-purple-500/30'
                        }`}>
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${estaPagado ? 'bg-green-500 text-black' : esEfectivo ? 'bg-red-500 text-white' : 'bg-purple-500 text-white'}`}>
                                    {estaPagado ? <CheckCircle size={20}/> : <DollarSign size={20}/>}
                                </div>
                                <div>
                                    <p className={`text-[10px] font-black uppercase tracking-wider ${estaPagado ? 'text-green-400' : esEfectivo ? 'text-red-400' : 'text-purple-400'}`}>
                                        {estaPagado ? 'PEDIDO PAGADO' : esEfectivo ? 'COBRAR EN EFECTIVO' : 'VERIFICAR YAPE'}
                                    </p>
                                    <p className="text-xl font-black text-white">S/ {p.total}</p>
                                </div>
                            </div>
                            
                            {/* Detalle de Vuelto (Solo si es Efectivo) */}
                            {!estaPagado && esEfectivo && p.monto_con_que_paga && (
                                <div className="text-right">
                                    <p className="text-[10px] text-gray-400 uppercase">Paga con</p>
                                    <p className="text-sm font-bold text-white">S/ {p.monto_con_que_paga}</p>
                                    <p className="text-[10px] text-red-400 font-bold mt-1">VUELTO: S/ {(p.monto_con_que_paga - p.total).toFixed(2)}</p>
                                </div>
                            )}
                        </div>

                        {/* BLOQUE DE GANANCIA DEL VIAJE */}
                        <div className="bg-[#0a0a0a] border border-green-900/30 p-4 rounded-xl mb-4 flex justify-between items-center relative overflow-hidden">
                            {/* Efecto de brillo de fondo */}
                            <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
                            
                            <div className="flex items-center gap-3">
                                <div className="bg-green-500/20 p-2 rounded-lg text-green-400">
                                    <Wallet size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tu Ganancia</p>
                                    <p className="text-xs text-gray-500">Por este viaje</p>
                                </div>
                            </div>
                            
                            <div className="text-right">
                                <p className="text-2xl font-black text-green-400 tracking-tight">
                                    S/ {parseFloat(p.comision_delivery).toFixed(2)}
                                </p>
                            </div>
                        </div>

                        {/* BOTÓN DE ACCIÓN DESLIZANTE (Simulado con click) */}
                        {!esEnRuta ? (
                            <button 
                                onClick={() => iniciarRuta(p.id)}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl text-lg shadow-lg shadow-blue-900/20 transition-transform active:scale-95 flex items-center justify-center gap-2"
                            >
                                <Navigation size={20}/> DESLIZAR PARA INICIAR
                            </button>
                        ) : (
                            <button 
                                onClick={() => finalizarEntrega(p.id, p.tipo_pago)}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-4 rounded-xl text-lg shadow-lg shadow-green-900/20 transition-transform active:scale-95 flex items-center justify-center gap-2"
                            >
                                <CheckCircle size={20}/> CONFIRMAR ENTREGA
                            </button>
                        )}

                    </div>
                </div>
                );
            })
        )}
      </div>
    </div>
  );
};

export default Delivery;