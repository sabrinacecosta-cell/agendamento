const express = require('express');
const router = express.Router();
const { oauth2Client, getAuthUrl } = require('../config/google');
const { setTokens, getTokens, isConnected } = require('../config/storage');

// Inicia o fluxo OAuth
router.get('/google', (req, res) => {
  const url = getAuthUrl();
  res.redirect(url);
});

// Callback do OAuth
router.get('/google/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'Código não fornecido' });
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    setTokens(tokens);
    
    // Redireciona para a página de admin
    res.redirect('http://localhost:5173/admin?connected=true');
  } catch (error) {
    console.error('Erro no callback OAuth:', error);
    res.redirect('http://localhost:5173/admin?error=auth_failed');
  }
});

// Verifica status da conexão
router.get('/status', (req, res) => {
  res.json({ connected: isConnected() });
});

// Desconecta
router.post('/disconnect', (req, res) => {
  setTokens(null);
  res.json({ success: true });
});

module.exports = router;
