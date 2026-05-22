const express = require('express');
const router = express.Router();
const { getEventsForDate } = require('../services/calendarService');
const { isConnected } = require('../config/storage');

router.get('/events/today', async (req, res) => {
  try {
    if (!isConnected()) {
      return res.json({ events: [], connected: false });
    }

    const today = new Date().toISOString().split('T')[0];
    const rawEvents = await getEventsForDate(today);

    const events = rawEvents
      .filter(e => e.start?.dateTime)
      .map(e => ({
        title: e.summary || '(sem título)',
        start: e.start.dateTime,
        end: e.end?.dateTime || e.start.dateTime,
        attendees: (e.attendees || []).map(a => a.displayName || a.email),
      }));

    res.json({ events, connected: true });
  } catch (err) {
    console.error('Erro ao buscar eventos do dia:', err);
    res.status(500).json({ error: 'Erro ao buscar eventos' });
  }
});

module.exports = router;
