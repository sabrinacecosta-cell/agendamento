const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, isConnected } = require('../config/storage');

// Retorna configurações
router.get('/settings', (req, res) => {
  const settings = getSettings();
  res.json({
    connected: isConnected(),
    settings,
  });
});

// Atualiza configurações
router.put('/settings', (req, res) => {
  const { duration, title, description, workStartHour, workEndHour } = req.body;

  const updates = {};
  
  if (duration !== undefined) {
    const dur = parseInt(duration);
    if (dur !== 30 && dur !== 60) {
      return res.status(400).json({ error: 'Duração deve ser 30 ou 60 minutos' });
    }
    updates.duration = dur;
  }

  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  
  if (workStartHour !== undefined) {
    const hour = parseInt(workStartHour);
    if (hour < 0 || hour > 23) {
      return res.status(400).json({ error: 'Hora de início inválida' });
    }
    updates.workStartHour = hour;
  }

  if (workEndHour !== undefined) {
    const hour = parseInt(workEndHour);
    if (hour < 0 || hour > 23) {
      return res.status(400).json({ error: 'Hora de fim inválida' });
    }
    updates.workEndHour = hour;
  }

  const settings = updateSettings(updates);
  res.json({ success: true, settings });
});

module.exports = router;
