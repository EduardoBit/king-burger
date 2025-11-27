import { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // NUEVO: Estado de carga inicial
  const [loading, setLoading] = useState(true); 

  useEffect(() => {
    // Al cargar la app, leemos el localStorage
    const savedUser = localStorage.getItem('fastfood_user');
    if (savedUser) {
        setUser(JSON.parse(savedUser));
    }
    // Importante: Avisamos que ya terminamos de verificar
    setLoading(false); 
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('fastfood_user', JSON.stringify(userData));
    localStorage.setItem('fastfood_token', token);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('fastfood_user');
    localStorage.removeItem('fastfood_token');
  };

  // Exportamos 'loading' junto con todo lo demás
  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};