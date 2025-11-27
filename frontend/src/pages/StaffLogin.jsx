import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Lock, User, ChefHat, Bike, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';

const StaffLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
        const res = await axios.post('http://localhost:3000/api/auth/login', { email, password });
        const usuario = res.data.user;

        if (usuario.rol === 2) {
            setError("Esta puerta es solo para colaboradores.");
            setLoading(false);
            return;
        }

        login(usuario, res.data.token);

        // Pequeño delay para ver la animación de éxito
        setTimeout(() => {
            switch (usuario.rol) {
                case 1: navigate('/admin'); break;
                case 3: navigate('/cocina'); break;
                case 4: navigate('/delivery'); break;
                default: setError("Rol no reconocido");
            }
        }, 500);

    } catch (error) {
        setError("Credenciales incorrectas. Intenta de nuevo.");
        setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 font-sans relative overflow-hidden">
      
      {/* === 1. BACKGROUND CINEMÁTICO === */}
      {/* Imagen de fondo con superposición oscura */}
      <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=2565&auto=format&fit=crop" 
            alt="Background" 
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/90 to-[#0a0a0a]/60"></div>
      </div>

      {/* === 2. TARJETA DE LOGIN (GLASS) === */}
      <div className="relative z-10 w-full max-w-md bg-black/40 backdrop-blur-xl border border-white/10 p-8 md:p-12 rounded-[2.5rem] shadow-2xl animate-fade-in-up">
        
        {/* Header de Marca */}
        <div className="text-center mb-10">
            <div className="bg-gradient-to-br from-red-600 to-red-800 w-20 h-20 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(220,38,38,0.5)] transform rotate-3 hover:rotate-0 transition-transform duration-500">
                <img src="/logo.png" className="w-12 h-12 object-contain brightness-0 invert" alt="Logo"/>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tighter mb-2">
                KING<span className="text-red-600">BURGER</span>
            </h1>
            <p className="text-gray-400 text-sm font-medium uppercase tracking-widest">Portal de Colaboradores</p>
        </div>

        {/* Mensaje de Error */}
        {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-xl text-sm flex items-center gap-3 animate-shake">
                <AlertCircle size={18} /> {error}
            </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase ml-2">Correo Corporativo</label>
                <div className="relative group">
                    <User className="absolute left-4 top-4 text-gray-500 group-focus-within:text-white transition-colors" size={20}/>
                    <input 
                        type="email" 
                        required
                        placeholder="usuario@kingburger.com"
                        className="w-full pl-12 p-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:border-red-600 focus:bg-white/10 focus:ring-1 focus:ring-red-600 outline-none transition-all"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                    />
                </div>
            </div>
            
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase ml-2">Contraseña</label>
                <div className="relative group">
                    <Lock className="absolute left-4 top-4 text-gray-500 group-focus-within:text-white transition-colors" size={20}/>
                    <input 
                        type="password" 
                        required
                        placeholder="••••••••"
                        className="w-full pl-12 p-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:border-red-600 focus:bg-white/10 focus:ring-1 focus:ring-red-600 outline-none transition-all"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                    />
                </div>
            </div>

            <button 
                type="submit" 
                disabled={loading}
                className={`w-full group relative overflow-hidden bg-white text-black font-black py-4 rounded-2xl shadow-lg hover:shadow-white/20 transition-all duration-300 flex items-center justify-center gap-2 ${loading ? 'opacity-70 cursor-not-allowed' : 'hover:scale-[1.02]'}`}
            >
                {loading ? (
                    <span className="animate-pulse">VALIDANDO...</span>
                ) : (
                    <>
                        INGRESAR AL SISTEMA <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform"/>
                    </>
                )}
                
                {/* Efecto de brillo en el botón */}
                <div className="absolute inset-0 h-full w-full scale-0 rounded-2xl transition-all duration-300 group-hover:scale-100 group-hover:bg-white/10"></div>
            </button>
        </form>

        {/* Footer de Roles */}
        <div className="mt-10 pt-6 border-t border-white/10">
            <p className="text-center text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-6">
                Áreas Autorizadas
            </p>
            
            <div className="flex justify-center gap-6">
                <div className="flex flex-col items-center gap-2 group cursor-default">
                    <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-yellow-400 group-hover:border-yellow-400/50 group-hover:bg-yellow-400/10 transition-all duration-300 shadow-lg">
                        <ShieldCheck size={20}/>
                    </div>
                    <span className="text-[9px] font-black tracking-[0.2em] text-gray-600 group-hover:text-yellow-400 transition-colors">
                        ADMIN
                    </span>
                </div>

                <div className="flex flex-col items-center gap-2 group cursor-default">
                    <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-red-500 group-hover:border-red-500/50 group-hover:bg-red-500/10 transition-all duration-300 shadow-lg">
                        <ChefHat size={20}/>
                    </div>
                    <span className="text-[9px] font-black tracking-[0.2em] text-gray-600 group-hover:text-red-500 transition-colors">
                        COCINA
                    </span>
                </div>

                <div className="flex flex-col items-center gap-2 group cursor-default">
                    <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-blue-400 group-hover:border-blue-400/50 group-hover:bg-blue-400/10 transition-all duration-300 shadow-lg">
                        <Bike size={20}/>
                    </div>
                    <span className="text-[9px] font-black tracking-[0.2em] text-gray-600 group-hover:text-blue-400 transition-colors">
                        RIDER
                    </span>
                </div>
            </div>
        </div>

      </div>
      
      {/* Footer de Copyright */}
      <div className="absolute bottom-4 text-center w-full text-[10px] text-gray-600 font-mono">
          SISTEMA INTERNO V2.0 • ACCESO RESTRINGIDO
      </div>

    </div>
  );
};

export default StaffLogin;