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
    return res.status(400).send('<h2>Erro: código de autorização não fornecido.</h2>');
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    setTokens(tokens);

    const scopes = (tokens.scope || '').split(' ');
    const hasCalendar = scopes.some(s => s.includes('calendar'));
    const hasGmail = scopes.some(s => s.includes('gmail'));

    res.send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<title>Autorização concluída</title>
<style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0f0f0f;color:#fff;}
.box{background:#1a1a1a;border:1px solid #333;border-radius:12px;padding:2.5rem 3rem;text-align:center;max-width:420px;}
h2{margin:0 0 1rem;font-size:1.3rem;}p{color:#aaa;margin:0.4rem 0;font-size:0.9rem;}
.badge{display:inline-block;margin:0.25rem;padding:0.2rem 0.65rem;border-radius:20px;font-size:0.8rem;font-weight:600;}
.ok{background:#1a3a1a;border:1px solid #2d7a2d;color:#4caf50;}
.miss{background:#3a1a1a;border:1px solid #7a2d2d;color:#f44336;}</style></head>
<body><div class="box">
<div style="font-size:2.5rem;margin-bottom:1rem">✅</div>
<h2>Autorização concluída!</h2>
<p>Novo token salvo com os escopos:</p>
<div style="margin:1rem 0">
  <span class="badge ${hasCalendar ? 'ok' : 'miss'}">${hasCalendar ? '✓' : '✗'} Google Calendar</span>
  <span class="badge ${hasGmail ? 'ok' : 'miss'}">${hasGmail ? '✓' : '✗'} Gmail</span>
</div>
<p style="margin-top:1.5rem;color:#666;font-size:0.8rem">Pode fechar esta aba.</p>
</div></body></html>`);
  } catch (error) {
    console.error('Erro no callback OAuth:', error);
    res.status(500).send('<h2>Erro na autorização. Verifique os logs do servidor.</h2>');
  }
});

// Rota temporária de reautorização com escopo Gmail
router.get('/reauth', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/gmail.readonly',
    ],
  });
  res.redirect(url);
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
