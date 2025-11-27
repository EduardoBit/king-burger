const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const crearIntentoPago = async (req, res) => {
    const { amount, userEmail } = req.body; 

    try {
        // Stripe cobra en centavos (céntimos). 
        // Si el total es S/ 50.00, Stripe necesita recibir 5000.
        // Math.round evita problemas con decimales extraños.
        const amountInCents = Math.round(amount * 100);

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInCents,
            currency: 'pen', // Cobramos en Soles
            receipt_email: userEmail, // Para enviar recibo (en modo live)
            payment_method_types: ['card'],
        });

        // Enviamos el "Secreto" al frontend para que termine la transacción
        res.json({ clientSecret: paymentIntent.client_secret });

    } catch (error) {
        console.error("Error Stripe:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { crearIntentoPago };