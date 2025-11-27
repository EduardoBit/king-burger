import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, Clock, ChefHat, UtensilsCrossed,LogOut, Flame, AlertTriangle, Timer } from 'lucide-react';
const socket = io('http://localhost:3000');

const Cocina = () => {
  const { user, logout } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const navigate = useNavigate();

  const cargarPedidosPendientes = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/pedidos/cocina');
      setPedidos(res.data);
    } catch (error) { console.error(error); }
  };

  useEffect(() => {
    cargarPedidosPendientes();

    socket.on('nuevo_pedido_cocina', (pedido) => {
      setPedidos((prev) => [...prev, pedido]);
      // Sonido de "Comanda Nueva" (Opcional)
      // new Audio('/new-order.mp3').play().catch(() => {}); 
    });

    socket.on('pedido_cancelado', ({ id }) => {
        setPedidos((prev) => prev.filter(p => p.id !== parseInt(id)));
    });

    return () => {
      socket.off('nuevo_pedido_cocina');
      socket.off('pedido_cancelado');
    };
  }, []);

  const empezarCocinar = async (id) => {
      await axios.patch(`http://localhost:3000/api/pedidos/${id}/preparando`);
      setPedidos(prev => prev.map(p => 
          p.id === id ? { ...p, estado_id: 2 } : p
      ));
  };

  const marcarListo = async (id) => {
    await axios.patch(`http://localhost:3000/api/pedidos/${id}/listo`);
    setPedidos((prev) => prev.filter(p => p.id !== id));
  };

  // Función para calcular tiempo transcurrido (Visual)
  const getTimeElapsed = (fecha) => {
      const diff = Date.now() - new Date(fecha).getTime();
      const minutes = Math.floor(diff / 60000);
      return minutes < 1 ? 'Ahora' : `${minutes} min`;
  };

  const handleLogout = () => {
      if(confirm("¿Terminar turno y salir?")) {
          logout();
          navigate('/sistema');
      }
  };


  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans p-4 pb-20">
      
      {/* === HEADER CORPORATIVO === */}
      <header className="bg-[#111] border-b border-white/10 sticky top-0 z-30 shadow-2xl mb-8 -mx-4 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
            <div className="bg-orange-600 p-2 rounded-xl shadow-[0_0_20px_rgba(234,88,12,0.4)] animate-pulse-slow">
                <ChefHat size={32} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
                <h1 className="text-2xl font-black tracking-tighter leading-none">KING<span className="text-orange-500">KITCHEN</span></h1>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> EN LÍNEA
                </span>
            </div>
        </div>
        
        {/* Widget de Métricas Rápidas */}
        <div className="flex gap-4">
            <div className="bg-white/5 border border-white/10 px-5 py-2 rounded-xl text-center">
                <p className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">En Cola</p>
                <p className="text-2xl font-black text-white">{pedidos.filter(p => p.estado_id === 1).length}</p>
            </div>
            <div className="bg-white/5 border border-white/10 px-5 py-2 rounded-xl text-center">
                <p className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">Cocinando</p>
                <p className="text-2xl font-black text-orange-500">{pedidos.filter(p => p.estado_id === 2).length}</p>
            </div>
            <button 
                    onClick={handleLogout}
                    className="bg-red-500/10 text-red-500 p-2 rounded-xl hover:bg-red-600 hover:text-white transition border border-red-500/20"
                >
                    <LogOut size={20}/>
            </button>
        </div>
        
      </header>

      {/* === GRID DE COMANDAS === */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {pedidos.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-40 opacity-20">
                <UtensilsCrossed size={120} />
                <h2 className="text-3xl font-black mt-6 tracking-tight uppercase">Estación Limpia</h2>
                <p className="text-lg font-medium">Esperando nuevas órdenes...</p>
            </div>
        ) : (
            pedidos.map((pedido) => {
                const esNuevo = pedido.estado_id === 1;
                const tiempo = getTimeElapsed(pedido.fecha_creacion || pedido.fecha || Date.now());
                
                return (
                <div key={pedido.id} className={`bg-[#e5e5e5] rounded-xl overflow-hidden shadow-2xl flex flex-col relative border-t-8 ${esNuevo ? 'border-orange-500 shadow-orange-900/20' : 'border-blue-500 shadow-blue-900/20'}`}>
                    
                    {/* CABECERA TICKET */}
                    <div className="bg-white p-4 border-b border-dashed border-gray-300 flex justify-between items-start">
                        <div>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded ${esNuevo ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                                {esNuevo ? 'NUEVA ORDEN' : 'EN PREPARACIÓN'}
                            </span>
                            <p className="text-4xl font-black text-gray-900 mt-1">#{pedido.id}</p>
                        </div>
                        <div className="text-right">
                            <div className="flex items-center justify-end gap-1 text-gray-500 font-bold text-xs mb-1">
                                <Timer size={12}/> Hace {tiempo}
                            </div>
                            <div className="flex items-center justify-end gap-1 text-gray-900 font-black text-xl">
                                <Clock size={18} className="text-gray-400"/>
                                {new Date(pedido.fecha_creacion || pedido.fecha || Date.now()).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                            </div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase mt-1 truncate max-w-[100px]" title={pedido.cliente.nombre}>
                                {pedido.cliente.nombre}
                            </p>
                        </div>
                    </div>

                    {/* LISTA DE PLATOS (CUERPO) */}
                    <div className="p-4 flex-1 bg-[#fcfcfc] relative">
                        {/* Fondo sutil de papel */}
                        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] pointer-events-none"></div>
                        
                        <ul className="space-y-3 relative z-10">
                            {pedido.items.map((item, index) => (
                                <li key={index} className="flex gap-3 items-start border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                                    <div className="bg-gray-900 text-white font-black text-lg h-8 w-8 flex items-center justify-center rounded shadow-md shrink-0 mt-0.5">
                                        {item.cantidad}
                                    </div>
                                    
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-800 text-lg leading-tight">
                                            {/* Limpiamos el nombre de paréntesis redundantes */}
                                            {item.nombre.split('(')[0]}
                                        </p>
                                        
                                        {/* NOTAS DEL CLIENTE (Destacadas) */}
                                        {(item.nota || item.notas) && (
                                            <div className="mt-2 bg-yellow-100 border-l-4 border-yellow-400 text-yellow-900 p-2 rounded-r text-sm font-bold flex items-start gap-2 animate-pulse-slow">
                                                <AlertTriangle size={16} className="shrink-0 mt-0.5"/>
                                                <span className="leading-tight">"{item.nota || item.notas}"</span>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* FOOTER DE ACCIÓN */}
                    <div className="p-3 bg-gray-200 border-t border-gray-300">
                        {esNuevo ? (
                            <button 
                                onClick={() => empezarCocinar(pedido.id)}
                                className="w-full bg-orange-600 hover:bg-orange-500 text-white font-black py-4 rounded-lg shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 text-lg uppercase tracking-wide"
                            >
                                <Flame size={24} fill="currentColor" /> ¡A COCINAR!
                            </button>
                        ) : (
                            <button 
                                onClick={() => marcarListo(pedido.id)}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-4 rounded-lg shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 text-lg uppercase tracking-wide"
                            >
                                <CheckCircle size={24} /> MARCAR LISTO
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

export default Cocina;