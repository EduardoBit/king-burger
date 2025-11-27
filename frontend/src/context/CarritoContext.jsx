import { createContext, useState, useContext } from 'react';

const CarritoContext = createContext();

export const useCarrito = () => useContext(CarritoContext);

export const CarritoProvider = ({ children }) => {
  const [carrito, setCarrito] = useState([]);
  const [total, setTotal] = useState(0);

  const agregarAlCarrito = (producto) => {
    setCarrito((prev) => {
      const existe = prev.find(item => item.id === producto.id);
      
      // Verificamos si es promo (1 o true) y si tiene un precio de promo válido
      const esPromo = (producto.es_promocion === 1 || producto.es_promocion === true) && producto.precio_promocion > 0;
      
      const precioFinal = esPromo ? parseFloat(producto.precio_promocion) : parseFloat(producto.precio);

      let nuevoCarrito;
      if (existe) {
        nuevoCarrito = prev.map(item => 
          item.id === producto.id 
            ? { 
                ...item, 
                cantidad: item.cantidad + 1, 
                precio: precioFinal, // Aseguramos que guarde el precio correcto
                subtotal: (item.cantidad + 1) * precioFinal 
              }
            : item
        );
      } else {
        nuevoCarrito = [...prev, { 
            ...producto, 
            cantidad: 1, 
            precio: precioFinal, // Guardamos el precio que se usará
            subtotal: precioFinal 
        }];
      }
      
      calcularTotal(nuevoCarrito);
      return nuevoCarrito;
    });
  };

  const eliminarDelCarrito = (id) => {
    setCarrito(prev => {
        const nuevo = prev.filter(item => item.id !== id);
        calcularTotal(nuevo);
        return nuevo;
    });
  };

  const calcularTotal = (lista) => {
    const suma = lista.reduce((acc, item) => acc + item.subtotal, 0);
    setTotal(suma);
  };

  const limpiarCarrito = () => {
    setCarrito([]);
    setTotal(0);
  };

  return (
    <CarritoContext.Provider value={{ carrito, total, agregarAlCarrito, eliminarDelCarrito, limpiarCarrito }}>
      {children}
    </CarritoContext.Provider>
  );
};