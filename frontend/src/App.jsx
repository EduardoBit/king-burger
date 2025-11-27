import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import ClienteMenu from './pages/ClienteMenu';
import Cocina from './pages/Cocina';
import Delivery from './pages/Delivery';
import Admin from './pages/Admin';
import StaffLogin from './pages/StaffLogin';
import ProtectedRoute from './components/ProtectedRoute';
function App() {
  return (
    <BrowserRouter>
    <Toaster richColors position="top-center" theme="dark" />
      <Routes>
        <Route path="/" element={<ClienteMenu />} />
        <Route path="/sistema" element={<StaffLogin />} />
        <Route path="/cocina" element={
    <ProtectedRoute allowedRoles={[1, 3]}> 
        <Cocina />
    </ProtectedRoute>
} />
        <Route path="/delivery" element={
    <ProtectedRoute allowedRoles={[1, 4]}>
        <Delivery />
    </ProtectedRoute>
} />
        <Route path="/admin" element={
    <ProtectedRoute allowedRoles={[1]}>
        <Admin />
    </ProtectedRoute>
} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;