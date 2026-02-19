const express = require('express');
const router = express.Router();
const { getAvailableDates, getAvailableSlots, getWeekSummary, createEvent } = require('../services/calendarService');
const { isConnected, getSettings } = require('../config/storage');

// Retorna configurações públicas (sem dados sensíveis)
router.get('/config', (req, res) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Sistema não configurado' });
  }

  const settings = getSettings();
  res.json({
    duration: settings.duration,
    title: settings.title,
    workStartHour: settings.workStartHour,
    workEndHour: settings.workEndHour,
  });
});

// Retorna resumo da semana
router.get('/week-summary', async (req, res) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Sistema não configurado' });
  }

  try {
    const summary = await getWeekSummary();
    res.json(summary);
  } catch (error) {
    console.error('Erro ao buscar resumo:', error);
    res.status(500).json({ error: 'Erro ao buscar resumo da semana' });
  }
});

// Retorna datas disponíveis
router.get('/dates', async (req, res) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Sistema não configurado' });
  }

  try {
    const dates = await getAvailableDates(30);
    res.json(dates);
  } catch (error) {
    console.error('Erro ao buscar datas:', error);
    res.status(500).json({ error: 'Erro ao buscar disponibilidade' });
  }
});

// Retorna horários disponíveis para uma data
router.get('/slots/:date', async (req, res) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Sistema não configurado' });
  }

  try {
    const { date } = req.params;
    const slots = await getAvailableSlots(date);
    res.json(slots);
  } catch (error) {
    console.error('Erro ao buscar slots:', error);
    res.status(500).json({ error: 'Erro ao buscar horários' });
  }
});

// Cria um agendamento
router.post('/schedule', async (req, res) => {
  if (!isConnected()) {
    return res.status(503).json({ error: 'Sistema não configurado' });
  }

  const { date, time, emails, title, duration } = req.body;

  // Validações
  if (!date || !time) {
    return res.status(400).json({ error: 'Data e horário são obrigatórios' });
  }

  // Validação de emails
  const emailList = Array.isArray(emails) ? emails : [emails];
  const validEmails = emailList.filter(e => e && e.trim());
  
  if (validEmails.length === 0) {
    return res.status(400).json({ error: 'Pelo menos um e-mail é obrigatório' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  for (const email of validEmails) {
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ error: `E-mail inválido: ${email}` });
    }
  }

  // Validação de duração
  if (duration && duration !== 30 && duration !== 60) {
    return res.status(400).json({ error: 'Duração deve ser 30 ou 60 minutos' });
  }

  try {
    const event = await createEvent({ date, time, emails: validEmails, title, duration });
    res.json({
      success: true,
      message: 'Agendamento confirmado! Os convites foram enviados por e-mail.',
      event,
    });
  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    res.status(400).json({ error: error.message || 'Erro ao criar agendamento' });
  }
});

module.exports = router;
