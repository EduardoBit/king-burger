import { useEffect, useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Edit,LayoutDashboard,DollarSign, TrendingUp, ShoppingBag ,Trash, Plus, Save, 
    X, Image as ImageIcon, Utensils, Layers, Settings, RotateCcw, Activity, XCircle,Package, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
const Admin = () => {
  // Estados Generales
  const [vista, setVista] = useState('platos'); // 'platos' o 'categorias'
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]); 
  const [pedidosActivos, setPedidosActivos] = useState([]); //cancelar pedidos
  const [metricas, setMetricas] = useState(null);//metricas usadas en graficos de ventas
  // Estados de Edición Platos
  const [modoEdicion, setModoEdicion] = useState(false);
  const [archivo, setArchivo] = useState(null);
  const initialFormPlato = { nombre: '', descripcion: '', precio: '', categoria_id: '', imagen_url: '', stock: 20, es_promocion: false, precio_promocion: '' };
  const [formPlato, setFormPlato] = useState(initialFormPlato);

  // Estados Categoría (CRUD)
  const initialFormCat = { id: null, nombre: '', descripcion: '' }; // Agregamos ID para saber si editamos
  const [formCat, setFormCat] = useState(initialFormCat);

  // --- CARGA DE DATOS ---
  const cargarDatos = async () => {
    try {
        const [resProd, resCat, resPed] = await Promise.all([
            axios.get('http://localhost:3000/api/productos'),
            axios.get('http://localhost:3000/api/categorias'),
            axios.get('http://localhost:3000/api/pedidos/activos-admin') //carga los pedidos
        ]);
        setProductos(resProd.data);
        setCategorias(resCat.data);
        setPedidosActivos(resPed.data); //guarda pedidos
        
        if(resCat.data.length > 0 && !formPlato.categoria_id) {
            setFormPlato(prev => ({...prev, categoria_id: resCat.data[0].id}));
        }
    } catch (e) { console.error("Error cargando datos"); }
  };

  //Funcion para cargar metricas
  const cargarMetricas = async () => {
        try {
            const res = await axios.get('http://localhost:3000/api/ventas/dashboard');
            setMetricas(res.data);
        } catch (e) { console.error(e); }
    };
  // Efecto 1: Carga inicial (Al abrir la página)
  useEffect(() => { cargarDatos(); }, []);
  // Efecto 2: Detector de cambio de vista
  useEffect(() => {
      if (vista === 'dashboard') {
          cargarMetricas();
      }
  }, [vista]);

  // --- LÓGICA PLATOS ---
  const handlePlatoChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormPlato({ ...formPlato, [name]: type === 'checkbox' ? checked : value });
  };

  const guardarProducto = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    
    // Validar categoria_id. Si está vacío, usamos la primera categoría de la lista disponible.
    let categoriaFinal = formPlato.categoria_id;
    if (!categoriaFinal && categorias.length > 0) {
        categoriaFinal = categorias[0].id;
    }
    // Agregamos los datos al FormData
    formData.append('nombre', formPlato.nombre);
    formData.append('descripcion', formPlato.descripcion);
    formData.append('precio', formPlato.precio);
    formData.append('categoria_id', categoriaFinal); // <--- Usamos la variable corregida
    formData.append('stock', formPlato.stock);
    formData.append('es_promocion', formPlato.es_promocion);
    formData.append('precio_promocion', formPlato.precio_promocion || '');

    // Imagen
    if (archivo) {
        // Si el usuario subió archivo nuevo, lo mandamos
        formData.append('imagen', archivo);
    } else {
        // Si no, mandamos la URL vieja para que el backend la mantenga
        formData.append('imagen_url', formPlato.imagen_url || '');
    }

    try {
        if (formPlato.id) await axios.put(`http://localhost:3000/api/productos/${formPlato.id}`, formData);
        else await axios.post('http://localhost:3000/api/productos', formData);
        
        cargarDatos(); 
        setFormPlato(initialFormPlato); 
        setArchivo(null); 
        setModoEdicion(false);
        toast.success("Plato guardado correctamente");
    } catch (error) { 
        console.error(error);
        toast.error('Error al guardar plato (Revisa consola)'); 
    }
  };

  const editarPlato = (prod) => {
    setFormPlato({ ...prod, es_promocion: prod.es_promocion === 1 || prod.es_promocion === true });
    setArchivo(null);
    setModoEdicion(true);
  };

  const eliminarPlato = async (id) => {
    if(!confirm("¿Eliminar plato?")) return;
    await axios.delete(`http://localhost:3000/api/productos/${id}`);
    cargarDatos();
  };

  // Lógica para cancelar desde Admin
  const cancelarPedidoAdmin = async (id) => {
      if(!confirm(`¿Seguro que deseas ANULAR el pedido #${id}?`)) return;
      try {
          await axios.patch(`http://localhost:3000/api/pedidos/${id}/cancelar`);
          toast.success("Pedido cancelado.");
          cargarDatos(); // Recargar tabla
      } catch (error) { toast.error("Error al cancelar"); }
  };

  // --- LÓGICA CATEGORÍAS ---
  const guardarCategoria = async (e) => {
      e.preventDefault();
      try {
          if (formCat.id) {
              // EDITAR
              await axios.put(`http://localhost:3000/api/categorias/${formCat.id}`, formCat);
              toast.success("Categoría actualizada");
          } else {
              // CREAR
              await axios.post('http://localhost:3000/api/categorias', formCat);
              toast.success("Categoría creada");
          }
          setFormCat(initialFormCat); // Limpiar
          cargarDatos();
      } catch (error) { toast.error("Error guardando categoría"); }
  };

  const editarCategoria = (cat) => {
      setFormCat(cat); // Cargar datos en el formulario lateral
      // Opcional: Scroll suave hacia el formulario en móviles
  };

  const cancelarEdicionCat = () => {
      setFormCat(initialFormCat);
  };

  const eliminarCategoria = async (id) => {
      if(!confirm("¿Eliminar categoría? Si tiene productos asociados fallará.")) return;
      try {
        await axios.delete(`http://localhost:3000/api/categorias/${id}`);
        cargarDatos();
      } catch (error) { toast.error("No se pudo eliminar (¿Tiene productos asignados?)"); }
  };

  const confirmarReembolso = async (id) => {
    if(!confirm("¿Confirmas que ya devolviste el dinero al cliente?")) return;
    try {
        await axios.patch(`http://localhost:3000/api/pedidos/${id}/reembolsar`);
        cargarDatos();
        toast.success("Deuda saldada");
    } catch (error) { toast.error("Error"); }
};

const formatearFecha = (fecha) => {
    if (!fecha) return "-";
    const date = new Date(fecha);
    return isNaN(date.getTime()) ? "Inválida" : date.toLocaleString();
};

const verificarPagoYape = async (id, referencia) => {
      if(!confirm(`¿Confirmas que recibiste el dinero del código ${referencia}?`)) return;
      try {
          await axios.patch(`http://localhost:3000/api/pedidos/${id}/confirmar-pago`);
          toast.success("Pago verificado"); // Si usas Sonner
          cargarDatos();
      } catch (error) { alert("Error"); }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex font-sans">
      {/* SIDEBAR */}
      <aside className="w-64 bg-gray-900 text-white hidden md:flex flex-col shadow-2xl z-10 sticky top-0 h-screen">
        <div className="p-8 border-b border-gray-800 flex flex-col items-center">
            <img src="/logo.png" alt="Admin" className="w-16 h-16 mb-4 bg-white rounded-full p-2 shadow-lg" />
            <h2 className="text-2xl font-black tracking-tighter">KING<span className="text-red-600">BURGER</span></h2>
            <p className="text-xs text-gray-500 font-bold tracking-widest uppercase mt-1">Admin Panel</p>
        </div>
        <nav className="flex-1 p-4 space-y-2 mt-4">
            <button 
                onClick={() => setVista('platos')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${vista === 'platos' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-400 hover:bg-gray-800'}`}
            >
                <Utensils size={20}/> Platos
            </button>
            <button 
                onClick={() => setVista('categorias')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${vista === 'categorias' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-400 hover:bg-gray-800'}`}
            >
                <Layers size={20}/> Categorías
            </button>
            <button 
                onClick={() => setVista('monitor')} 
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${vista === 'monitor' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-400 hover:bg-gray-800'}`}
            >
                <Activity size={20}/> Monitor Pedidos
            </button>
            <button 
                onClick={() => setVista('dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${vista === 'dashboard' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-400 hover:bg-gray-800'}`}
            >
                <LayoutDashboard size={20}/> Dashboard
            </button>
        </nav>
      </aside>

      {/* AREA PRINCIPAL */}
      <main className="flex-1 overflow-y-auto h-screen">
        
        {/* HEADER */}
        <header className="bg-white p-8 shadow-sm flex justify-between items-center sticky top-0 z-10 border-b border-gray-100">
            <div>
                <h1 className="text-3xl font-black text-gray-800 uppercase">{vista}</h1>
                <p className="text-gray-500">Administración del sistema.</p>
            </div>
            {vista === 'platos' && (
                <button onClick={() => { setFormPlato(initialFormPlato); setArchivo(null); setModoEdicion(true); }} className="bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-all active:scale-95">
                    <Plus size={20}/> Nuevo Plato
                </button>
            )}
        </header>

        <div className="p-8">
            
            {/* === VISTA DE PLATOS === */}
            {vista === 'platos' && (
                <div className="flex gap-8 items-start relative">
                    {/* TABLA PLATOS */}
                    <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold tracking-wider border-b">
                                <tr>
                                    <th className="p-5">Producto</th>
                                    <th className="p-5">Precio</th>
                                    <th className="p-5">Stock</th>
                                    <th className="p-5">Categoría</th>
                                    <th className="p-5 text-center">Estado</th>
                                    <th className="p-5 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {productos.map(p => (
                                    <tr key={p.id} className="hover:bg-red-50/30 transition-colors group">
                                        <td className="p-5 flex items-center gap-4">
                                            <img src={p.imagen_url || 'https://via.placeholder.com/50'} className="w-12 h-12 rounded-lg object-cover bg-gray-100 shadow-sm" alt=""/>
                                            <div>
                                                <span className="font-bold text-gray-800 block">{p.nombre}</span>
                                                <span className="text-xs text-gray-400 line-clamp-1">{p.descripcion}</span>
                                            </div>
                                        </td>
                                        <td className="p-5 font-medium text-gray-600">S/ {p.precio}</td>
                                        <td className="p-5">
                                            <span className={`font-bold px-2 py-1 rounded text-xs ${p.stock === 0 ? 'bg-red-100 text-red-600' : p.stock < 10 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                                                {p.stock} u.
                                            </span>
                                        </td>
                                        <td className="p-5"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-bold uppercase">{p.categoria_nombre}</span></td>
                                        <td className="p-5 text-center">
                                            {p.es_promocion ? <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-black">PROMO</span> : '-'}
                                        </td>
                                        <td className="p-5 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => editarPlato(p)} className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition"><Edit size={18}/></button>
                                                <button onClick={() => eliminarPlato(p.id)} className="bg-red-50 text-red-600 p-2 rounded-lg hover:bg-red-100 transition"><Trash size={18}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* FORMULARIO PLATOS (MODAL) */}
                    {modoEdicion && (
                        <div className="w-[400px] bg-white rounded-2xl shadow-2xl p-6 border border-gray-200 sticky top-4 animate-in slide-in-from-right duration-300 overflow-y-auto max-h-[calc(100vh-40px)]">
                            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
                                <h3 className="font-black text-xl text-gray-900">{formPlato.id ? 'Editar' : 'Crear'} Plato</h3>
                                <button onClick={() => setModoEdicion(false)} className="text-gray-400 hover:text-red-500 transition bg-gray-100 p-1 rounded-full"><X size={20}/></button>
                            </div>
                            
                            <form onSubmit={guardarProducto} className="space-y-5">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">Nombre</label>
                                    <input name="nombre" value={formPlato.nombre} onChange={handlePlatoChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:border-gray-400 focus:ring-0 focus:outline-none transition" placeholder="Ej: Hamburguesa Royal" required />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500 uppercase ml-1">Precio</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-3.5 text-gray-400 font-bold text-sm">S/</span>
                                            <input type="number" step="0.10" name="precio" value={formPlato.precio} onChange={handlePlatoChange} className="w-full pl-8 p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:border-gray-400 focus:outline-none" placeholder="0.00" required />
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500 uppercase ml-1">Stock</label>
                                        <div className="relative">
                                            <Package size={16} className="absolute left-3 top-3.5 text-gray-400"/>
                                            <input type="number" name="stock" value={formPlato.stock} onChange={handlePlatoChange} className="w-full pl-10 p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:border-gray-400 focus:outline-none" required />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">Categoría</label>
                                    <select name="categoria_id" value={formPlato.categoria_id} onChange={handlePlatoChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none">
                                        {categorias.map(cat => <option key={cat.id} value={cat.id}>{cat.nombre}</option>)}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">Descripción</label>
                                    <textarea name="descripcion" value={formPlato.descripcion} onChange={handlePlatoChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-gray-400 focus:outline-none resize-none h-24 text-sm" placeholder="Ingredientes y detalles..." />
                                </div>

                                {/* SECCIÓN DE IMAGEN MEJORADA */}
                                <div className="space-y-2">
                                     <label className="text-xs font-bold text-gray-500 uppercase ml-1">Imagen {formPlato.id && '(Opcional)'}</label>
                                     
                                     {formPlato.imagen_url && !archivo && (
                                         <div className="relative mb-2 group rounded-xl overflow-hidden border border-gray-200">
                                             <img src={formPlato.imagen_url} className="w-full h-32 object-cover opacity-90 group-hover:opacity-100 transition"/>
                                             <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] text-center py-1 font-medium backdrop-blur-sm">
                                                 Imagen actual en servidor
                                             </div>
                                         </div>
                                     )}

                                     <label className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-xl cursor-pointer transition ${archivo ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:bg-gray-50 hover:border-gray-400'}`}>
                                        {archivo ? (
                                            <div className="text-center">
                                                <CheckCircle size={24} className="text-green-600 mx-auto mb-1"/>
                                                <span className="text-xs font-bold text-green-700 line-clamp-1 px-2">{archivo.name}</span>
                                                <span className="text-[10px] text-green-600 font-bold">Click para cambiar</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-gray-400">
                                                <ImageIcon size={24} className="mb-2"/>
                                                <span className="text-xs text-gray-500 font-medium">
                                                    {formPlato.id ? "Click para reemplazar imagen" : "Subir foto del plato"}
                                                </span>
                                            </div>
                                        )}
                                        <input type="file" className="hidden" onChange={(e) => setArchivo(e.target.files[0])} accept="image/*" />
                                    </label>
                                </div>

                                <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100">
                                    <label className="flex items-center gap-3 font-bold text-gray-800 cursor-pointer select-none">
                                        <input type="checkbox" name="es_promocion" checked={formPlato.es_promocion} onChange={handlePlatoChange} className="w-5 h-5 accent-red-600"/>
                                        En Promoción
                                    </label>
                                    {formPlato.es_promocion && (
                                        <div className="mt-3 animate-in slide-in-from-top-2">
                                            <label className="text-[10px] font-bold text-yellow-700 uppercase ml-1">Precio Oferta</label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-2.5 text-red-400 font-bold text-sm">S/</span>
                                                <input type="number" step="0.10" name="precio_promocion" value={formPlato.precio_promocion} onChange={handlePlatoChange} className="w-full pl-8 p-2 bg-white border border-yellow-200 rounded-lg font-black text-red-600 focus:outline-none" placeholder="0.00" />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* BOTONES DE ACCIÓN (GRID) */}
                                <div className="flex gap-3 pt-2">
                                    <button type="button" onClick={() => setModoEdicion(false)} className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-xl font-bold hover:bg-gray-200 transition-all">
                                        CANCELAR
                                    </button>
                                    <button type="submit" className="flex-[2] bg-[#0a0a0a] text-white py-4 rounded-xl font-bold hover:bg-red-600 transition-all shadow-lg hover:shadow-red-900/20">
                                        {formPlato.id ? 'GUARDAR CAMBIOS' : 'CREAR PLATO'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* === VISTA DE CATEGORÍAS (CRUD COMPLETO) === */}
            {vista === 'categorias' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                    
                    {/* Lista */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="font-black text-xl mb-4 text-gray-800">Categorías Existentes</h3>
                        <ul className="space-y-3">
                            {categorias.map(cat => (
                                <li key={cat.id} className={`flex justify-between items-center p-4 rounded-xl border transition-all ${formCat.id === cat.id ? 'bg-yellow-50 border-yellow-400 ring-1 ring-yellow-400' : 'bg-gray-50 border-gray-100 hover:border-gray-200'}`}>
                                    <div>
                                        <span className="font-bold text-gray-800 block">{cat.nombre}</span>
                                        <span className="text-xs text-gray-400">{cat.descripcion}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => editarCategoria(cat)} className="bg-white text-blue-600 hover:bg-blue-50 p-2 rounded-lg border border-gray-200 shadow-sm transition"><Edit size={16}/></button>
                                        <button onClick={() => eliminarCategoria(cat.id)} className="bg-white text-red-500 hover:bg-red-50 p-2 rounded-lg border border-gray-200 shadow-sm transition"><Trash size={16}/></button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Formulario Categoría (Crear / Editar) */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-black text-xl text-gray-800">
                                {formCat.id ? `Editando: ${formCat.nombre}` : 'Nueva Categoría'}
                            </h3>
                            {formCat.id && (
                                <button onClick={cancelarEdicionCat} className="text-xs font-bold text-red-500 flex items-center gap-1 hover:bg-red-50 px-2 py-1 rounded">
                                    <RotateCcw size={12}/> Cancelar
                                </button>
                            )}
                        </div>
                        
                        <form onSubmit={guardarCategoria} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Nombre</label>
                                <input 
                                    value={formCat.nombre} 
                                    onChange={e => setFormCat({...formCat, nombre: e.target.value})}
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:border-red-500 focus:outline-none" 
                                    placeholder="Ej: Postres" required 
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Descripción</label>
                                <input 
                                    value={formCat.descripcion} 
                                    onChange={e => setFormCat({...formCat, descripcion: e.target.value})}
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-red-500 focus:outline-none" 
                                    placeholder="Ej: Dulces y helados" 
                                />
                            </div>
                            <button type="submit" className={`w-full py-3 rounded-xl font-bold text-white transition-all shadow-lg ${formCat.id ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-900 hover:bg-red-600'}`}>
                                {formCat.id ? 'ACTUALIZAR CATEGORÍA' : 'CREAR CATEGORÍA'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* === VISTA MONITOR DE PEDIDOS === */}
            {vista === 'monitor' && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-black text-xl text-gray-800">Pedidos en Curso</h3>
                        <button onClick={cargarDatos} className="text-sm text-blue-600 font-bold hover:underline">Actualizar</button>
                    </div>
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold tracking-wider border-b">
                            <tr>
                                <th className="p-5">ID</th>
                                <th className="p-5">Cliente</th>
                                <th className="p-5">Total</th>
                                <th className="p-5">Estado</th>
                                <th className="p-5">Fecha</th>
                                <th className="p-5 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {pedidosActivos.length === 0 ? (
                                <tr><td colSpan="6" className="p-8 text-center text-gray-400">No hay pedidos activos</td></tr>
                            ) : (
                                pedidosActivos.map(p => (
                                    <tr key={p.id} className={`transition-colors border-b ${
                                        p.estado_reembolso === 'PENDIENTE' ? 'bg-red-50 hover:bg-red-100' : 
                                        p.estado_id === 6 ? 'bg-gray-100 text-gray-400' : // Cancelados normales en gris
                                        'hover:bg-gray-50'
                                    }`}>
                                        <td className="p-5 font-bold">#{p.id}</td>
                                        <td className="p-5">
                                            <p className="font-bold">{p.cliente}</p>
                                            {/* ALERTA DE DEUDA */}
                                            {p.estado_reembolso === 'PENDIENTE' && (
                                                <span className="text-[10px] bg-red-600 text-white px-2 py-1 rounded font-black uppercase tracking-wider animate-pulse block w-fit mt-1">
                                                    Devolución Pendiente
                                                </span>
                                            )}
                                            {p.estado_reembolso === 'COMPLETADO' && (
                                                <span className="text-[10px] bg-green-100 text-green-600 px-2 py-1 rounded font-bold uppercase tracking-wider block w-fit mt-1">
                                                    Reembolsado
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-5">
                                            <p className="font-black">S/ {p.total}</p>
                                            <div className="mt-1">
                                                {p.tipo_pago === 'ONLINE' && (
                                                    <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded uppercase">
                                                         Tarjeta (Stripe/MP)
                                                    </span>
                                                )}
                                                {p.tipo_pago === 'CONTRAENTREGA_DIGITAL' && (
                                                    <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-1 rounded uppercase">
                                                         Billetera (Yape/Plin)
                                                    </span>
                                                )}
                                                {(p.tipo_pago === 'CONTRAENTREGA_EFECTIVO' || p.tipo_pago === 'CONTRAENTREGA') && (
                                                    <span className="text-[10px] font-bold bg-yellow-100 text-yellow-800 px-2 py-1 rounded uppercase">
                                                         Efectivo
                                                    </span>
                                                )}
                                            </div>
                                            {p.referencia_pago && (
                                                <div className="flex items-center gap-1 text-[10px] bg-purple-50 text-purple-700 px-2 py-1 rounded border border-purple-100 w-fit">
                                                    <span className="font-bold">YAPE/REF:</span>
                                                    <span className="font-mono select-all">{p.referencia_pago}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-5">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                                p.estado_id === 1 ? 'bg-blue-100 text-blue-600' :
                                                p.estado_id === 2 ? 'bg-orange-100 text-orange-600' :
                                                p.estado_id === 3 ? 'bg-yellow-100 text-yellow-700' :
                                                p.estado_id === 4 ? 'bg-indigo-100 text-indigo-600' :
                                                p.estado_id === 6 ? 'bg-gray-200 text-gray-500 line-through' : 
                                                'bg-green-100 text-green-600'
                                            }`}>
                                                {p.estado_nombre}
                                            </span>
                                        </td>
                                        {/* FECHA CORREGIDA */}
                                        <td className="p-5 text-sm opacity-70">
                                            {formatearFecha(p.fecha_creacion)}
                                        </td>
                                        
                                        <td className="p-5 text-right">
                                            {/*YAPE PENDIENTE DE VERIFICACIÓN */}
                                            {p.tipo_pago === 'CONTRAENTREGA_DIGITAL' && p.esta_pagado === 0 && p.estado_id !== 6 && (
                                                    <div className="flex flex-col items-end gap-2 mb-2">
                                                        <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-1 rounded border border-purple-200 font-mono">
                                                            Ref: {p.referencia_pago}
                                                        </span>
                                                        <button 
                                                            onClick={() => verificarPagoYape(p.id, p.referencia_pago)}
                                                            className="bg-purple-600 text-white px-3 py-1.5 rounded-lg font-bold text-xs hover:bg-purple-700 transition shadow-md flex items-center gap-1"
                                                        >
                                                            <CheckCircle size={14}/> CONFIRMAR PAGO
                                                        </button>
                                                    </div>
                                                )}
                                            {/* DEBEMOS DINERO -> Botón Reembolsar */}
                                            {p.estado_reembolso === 'PENDIENTE' ? (
                                                <button 
                                                    onClick={() => confirmarReembolso(p.id)} 
                                                    className="bg-green-600 text-white px-4 py-2 rounded-lg font-bold text-xs hover:bg-green-700 transition-all shadow-lg flex items-center gap-2 ml-auto"
                                                >
                                                    <DollarSign size={16}/> MARCAR REEMBOLSADO
                                                </button>
                                            ) : (
                                                // NO CANCELADO AÚN -> Botón Cancelar
                                                p.estado_id !== 6 && (
                                                    <button 
                                                        onClick={() => cancelarPedidoAdmin(p.id)} 
                                                        className="bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold text-xs hover:bg-red-600 hover:text-white transition-all flex items-center gap-2 ml-auto"
                                                    >
                                                        <X size={16}/> CANCELAR
                                                    </button>
                                                )
                                            )}
                                            
                                            {p.estado_id === 6 && p.estado_reembolso !== 'PENDIENTE' && (
                                                <span className="text-xs font-bold text-gray-400">Anulado</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {vista === 'dashboard' && metricas && (
                <div className="space-y-8 animate-fade-in">
                    
                    {/* TARJETAS DE RESUMEN */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                            <div className="bg-green-100 p-4 rounded-full text-green-600"><DollarSign size={32}/></div>
                            <div>
                                <p className="text-gray-500 text-sm font-bold uppercase">Ventas Hoy</p>
                                <h3 className="text-3xl font-black text-gray-900">S/ {metricas.hoy.total || 0}</h3>
                            </div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                            <div className="bg-blue-100 p-4 rounded-full text-blue-600"><ShoppingBag size={32}/></div>
                            <div>
                                <p className="text-gray-500 text-sm font-bold uppercase">Pedidos Hoy</p>
                                <h3 className="text-3xl font-black text-gray-900">{metricas.hoy.cantidad || 0}</h3>
                            </div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                            <div className="bg-purple-100 p-4 rounded-full text-purple-600"><TrendingUp size={32}/></div>
                            <div>
                                <p className="text-gray-500 text-sm font-bold uppercase">Ticket Promedio</p>
                                <h3 className="text-3xl font-black text-gray-900">
                                    S/ {metricas.hoy.cantidad ? (metricas.hoy.total / metricas.hoy.cantidad).toFixed(2) : 0}
                                </h3>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        
                        {/* GRÁFICO DE BARRAS (VENTAS SEMANALES) */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-96">
                            <h3 className="font-black text-xl text-gray-800 mb-6">Tendencia de Ventas (7 días)</h3>
                            <ResponsiveContainer width="100%" height="85%">
                                <BarChart data={metricas.grafico}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                                    <XAxis dataKey="fecha" axisLine={false} tickLine={false}/>
                                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `S/${value}`}/>
                                    <Tooltip 
                                        contentStyle={{borderRadius:'10px', border:'none', boxShadow:'0 10px 20px rgba(0,0,0,0.1)'}}
                                        cursor={{fill: '#f3f4f6'}}
                                    />
                                    <Bar dataKey="venta" fill="#ef4444" radius={[10, 10, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* TOP PRODUCTOS */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-black text-xl text-gray-800 mb-6"> Top 5 Más Vendidos</h3>
                            <ul className="space-y-4">
                                {metricas.top.map((prod, index) => (
                                    <li key={index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition">
                                        <div className="flex items-center gap-4">
                                            <span className={`font-black text-lg w-8 h-8 flex items-center justify-center rounded-full ${index === 0 ? 'bg-yellow-400 text-black' : 'bg-gray-100 text-gray-500'}`}>
                                                {index + 1}
                                            </span>
                                            <span className="font-bold text-gray-700">{prod.nombre}</span>
                                        </div>
                                        <span className="bg-red-50 text-red-600 font-bold px-3 py-1 rounded-full text-sm">
                                            {prod.vendidos} und.
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

        </div>
      </main>
    </div>
  );
};

export default Admin;