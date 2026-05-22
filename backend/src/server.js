require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const bookingRoutes = require('./routes/booking');
const adminRoutes = require('./routes/admin');
const agendaRoutes = require('./routes/agenda');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'https://dashboardconsorcio.up.railway.app'],
  credentials: true,
}));
app.use(express.json());

// Rotas
app.use('/auth', authRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agenda', agendaRoutes);

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'API de Agendamento',
    version: '1.0.0',
    endpoints: {
      auth: {
        connect: 'GET /auth/google',
        callback: 'GET /auth/google/callback',
        status: 'GET /auth/status',
        disconnect: 'POST /auth/disconnect',
      },
      booking: {
        config: 'GET /api/booking/config',
        dates: 'GET /api/booking/dates',
        slots: 'GET /api/booking/slots/:date',
        schedule: 'POST /api/booking/schedule',
      },
      admin: {
        settings: 'GET /api/admin/settings',
        update: 'PUT /api/admin/settings',
      },
    },
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
