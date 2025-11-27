import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth(); // Traemos el loading

  //MIENTRAS CARGA: Mostramos una pantalla negra con spinner (Evita el parpadeo al login)
  if (loading) {
      return (
          <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-red-600 border-opacity-50"></div>
          </div>
      );
  }

  // SI TERMINÓ DE CARGAR Y NO HAY USUARIO: Ahora sí, adiós.
  if (!user) {
      return <Navigate to="/sistema" replace />;
  }

  // SI ESTÁ LOGUEADO PERO NO TIENE PERMISO (Ej: Rider queriendo entrar a Admin)
  if (allowedRoles && !allowedRoles.includes(user.rol)) {
      return (
          <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-4 text-center">
              <h1 className="text-4xl font-black text-red-600 mb-4">403</h1>
              <p className="text-xl font-bold">Acceso Restringido</p>
              <p className="text-gray-500 mt-2">No tienes permisos para ver esta sección.</p>
          </div>
      );
  }

  // SI TODO BIEN: Pase adelante
  return children;
};

export default ProtectedRoute;