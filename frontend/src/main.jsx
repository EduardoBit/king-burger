import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
// Importamos el proveedor
import { CarritoProvider } from './context/CarritoContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
const stripePromise = loadStripe('pk_test_51SVxN11AitQmMHt660Iu0kA8CPtGAR6ZQ64LHyMnLEDbqi7LNlMjFPXU4QqXIW0LLHFuTDfNUzLdjiMYG6PKQ1FR00L0PzytWj');
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <CarritoProvider>
         <Elements stripe={stripePromise}>
           <App />
        </Elements>
      </CarritoProvider>
    </AuthProvider>
  </React.StrictMode>,
)
