const { getCalendar } = require('../config/google');
const { getTokens, getSettings } = require('../config/storage');
const { startOfDay, endOfDay, addDays, setHours, setMinutes, format, parseISO, isWeekend, isBefore, addMinutes } = require('date-fns');
const { toZonedTime, fromZonedTime } = require('date-fns-tz');

async function getEventsForDate(date) {
  const tokens = getTokens();
  if (!tokens) throw new Error('Google Calendar não conectado');

  const settings = getSettings();
  const calendar = getCalendar(tokens);

  const timeMin = startOfDay(new Date(date)).toISOString();
  const timeMax = endOfDay(new Date(date)).toISOString();

  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: 'startTime',
  });

  return response.data.items || [];
}

async function getAvailableSlots(date) {
  const settings = getSettings();
  const dateObj = new Date(date);

  // Não permite fins de semana
  if (isWeekend(dateObj)) {
    return [];
  }

  // Não permite datas passadas
  const now = new Date();
  if (isBefore(endOfDay(dateObj), now)) {
    return [];
  }

  const events = await getEventsForDate(date);
  const slots = [];

  // Gera slots do dia
  const { workStartHour, workEndHour, duration, timezone } = settings;
  
  // Horário de almoço bloqueado (12:00 às 13:45)
  const lunchStart = setMinutes(setHours(dateObj, 12), 0);
  const lunchEnd = setMinutes(setHours(dateObj, 13), 45);
  
  let currentTime = setMinutes(setHours(dateObj, workStartHour), 0);
  const dayEnd = setMinutes(setHours(dateObj, workEndHour), 0);

  while (isBefore(currentTime, dayEnd)) {
    const slotEnd = addMinutes(currentTime, duration);
    
    // Verifica se o slot termina antes do fim do expediente
    if (isBefore(dayEnd, slotEnd)) break;

    // Verifica se não é no passado
    if (isBefore(currentTime, now)) {
      currentTime = addMinutes(currentTime, duration);
      continue;
    }

    // Verifica se está no horário de almoço (12:00 às 13:45)
    const isLunchTime = (currentTime < lunchEnd && slotEnd > lunchStart);
    
    if (isLunchTime) {
      currentTime = addMinutes(currentTime, duration);
      continue;
    }

    // Verifica conflito com eventos existentes
    const hasConflict = events.some(event => {
      if (!event.start?.dateTime || !event.end?.dateTime) return false;
      
      const eventStart = new Date(event.start.dateTime);
      const eventEnd = new Date(event.end.dateTime);
      
      // Há conflito se o slot sobrepõe o evento
      return (currentTime < eventEnd && slotEnd > eventStart);
    });

    if (!hasConflict) {
      slots.push({
        start: currentTime.toISOString(),
        end: slotEnd.toISOString(),
        label: format(currentTime, 'HH:mm'),
      });
    }

    currentTime = addMinutes(currentTime, duration);
  }

  return slots;
}

async function getAvailableDates(daysAhead = 30) {
  const dates = [];
  const today = new Date();

  for (let i = 0; i < daysAhead; i++) {
    const date = addDays(today, i);
    
    // Pula fins de semana
    if (isWeekend(date)) continue;

    const slots = await getAvailableSlots(date.toISOString().split('T')[0]);
    
    if (slots.length > 0) {
      dates.push({
        date: format(date, 'yyyy-MM-dd'),
        label: format(date, 'dd/MM/yyyy'),
        dayOfWeek: format(date, 'EEEE'),
        slotsAvailable: slots.length,
      });
    }
  }

  return dates;
}

async function getWeekSummary() {
  const settings = getSettings();
  const today = new Date();
  const weekDays = [];

  // Pega os próximos 5 dias úteis
  let daysAdded = 0;
  let currentDay = today;
  
  while (daysAdded < 5) {
    if (!isWeekend(currentDay)) {
      const dateStr = format(currentDay, 'yyyy-MM-dd');
      const events = await getEventsForDate(dateStr);
      
      // Gera todos os slots do dia
      const allSlots = [];
      const { workStartHour, workEndHour } = settings;
      
      // Horário de almoço
      const lunchStart = setMinutes(setHours(new Date(currentDay), 12), 0);
      const lunchEnd = setMinutes(setHours(new Date(currentDay), 13), 45);
      
      let slotTime = setMinutes(setHours(new Date(currentDay), workStartHour), 0);
      const dayEnd = setMinutes(setHours(new Date(currentDay), workEndHour), 0);
      
      while (isBefore(slotTime, dayEnd)) {
        const slotEnd60 = addMinutes(slotTime, 60);
        
        // Pula horário de almoço
        const isLunch = (slotTime < lunchEnd && slotEnd60 > lunchStart);
        
        if (!isLunch) {
          // Verifica se está ocupado
          const isOccupied = events.some(event => {
            if (!event.start?.dateTime || !event.end?.dateTime) return false;
            const eventStart = new Date(event.start.dateTime);
            const eventEnd = new Date(event.end.dateTime);
            return (slotTime < eventEnd && slotEnd60 > eventStart);
          });
          
          // Verifica se é passado
          const isPast = isBefore(slotTime, new Date());
          
          allSlots.push({
            time: format(slotTime, 'HH:mm'),
            status: isPast ? 'past' : (isOccupied ? 'occupied' : 'available'),
          });
        }
        
        slotTime = addMinutes(slotTime, 60);
      }
      
      weekDays.push({
        date: dateStr,
        dayName: format(currentDay, 'EEEE'),
        dayNumber: format(currentDay, 'dd'),
        month: format(currentDay, 'MMM'),
        slots: allSlots,
      });
      
      daysAdded++;
    }
    currentDay = addDays(currentDay, 1);
  }
  
  return weekDays;
}

async function createEvent({ date, time, emails, title, duration }) {
  const tokens = getTokens();
  if (!tokens) throw new Error('Google Calendar não conectado');

  const settings = getSettings();
  const calendar = getCalendar(tokens);

  // Usa duração personalizada ou padrão
  const eventDuration = duration || settings.duration;
  const eventTitle = title || settings.title;

  const startTime = new Date(time);
  const endTime = addMinutes(startTime, eventDuration);

  // Verifica conflito antes de criar
  const events = await getEventsForDate(date);
  const hasConflict = events.some(event => {
    if (!event.start?.dateTime || !event.end?.dateTime) return false;
    const eventStart = new Date(event.start.dateTime);
    const eventEnd = new Date(event.end.dateTime);
    return (startTime < eventEnd && endTime > eventStart);
  });

  if (hasConflict) {
    throw new Error('Este horário não está mais disponível');
  }

  // Prepara lista de convidados
  const attendeesList = Array.isArray(emails) ? emails : [emails];
  const attendees = attendeesList
    .filter(e => e && e.trim())
    .map(email => ({ email: email.trim() }));

  const event = {
    summary: eventTitle,
    description: `${settings.description}\n\nParticipantes: ${attendeesList.join(', ')}`,
    start: {
      dateTime: startTime.toISOString(),
      timeZone: settings.timezone,
    },
    end: {
      dateTime: endTime.toISOString(),
      timeZone: settings.timezone,
    },
    attendees: attendees,
    conferenceData: {
      createRequest: {
        requestId: `meet-${Date.now()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };

  const response = await calendar.events.insert({
    calendarId: 'primary',
    resource: event,
    conferenceDataVersion: 1,
    sendUpdates: 'all',
  });

  return {
    id: response.data.id,
    summary: response.data.summary,
    start: response.data.start,
    end: response.data.end,
    meetLink: response.data.conferenceData?.entryPoints?.[0]?.uri || null,
    htmlLink: response.data.htmlLink,
  };
}

module.exports = {
  getEventsForDate,
  getAvailableSlots,
  getAvailableDates,
  getWeekSummary,
  createEvent,
};
