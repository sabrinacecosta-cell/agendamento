import { useState, useEffect } from 'react';
import api from '../services/api';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function Booking() {
  const [weekSummary, setWeekSummary] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [formData, setFormData] = useState({ 
    emails: [''], 
    title: '',
    duration: 60 
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [step, setStep] = useState(1);

  useEffect(() => {
    loadWeekSummary();
  }, []);

  async function loadWeekSummary() {
    try {
      const response = await api.get('/api/booking/week-summary');
      setWeekSummary(response.data);
    } catch (err) {
      setError('Sistema indisponível no momento');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectDate(date) {
    setSelectedDate(date);
    setSelectedSlot(null);
    setStep(2);
    
    try {
      const response = await api.get(`/api/booking/slots/${date.date}`);
      setSlots(response.data);
    } catch (err) {
      setError('Erro ao carregar horários');
    }
  }

  function handleSelectSlot(slot) {
    setSelectedSlot(slot);
    setStep(3);
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  function handleEmailChange(index, value) {
    const newEmails = [...formData.emails];
    newEmails[index] = value;
    setFormData(prev => ({ ...prev, emails: newEmails }));
  }

  function addEmailField() {
    setFormData(prev => ({ ...prev, emails: [...prev.emails, ''] }));
  }

  function removeEmailField(index) {
    if (formData.emails.length > 1) {
      const newEmails = formData.emails.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, emails: newEmails }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await api.post('/api/booking/schedule', {
        date: selectedDate.date,
        time: selectedSlot.start,
        emails: formData.emails.filter(e => e.trim()),
        title: formData.title || undefined,
        duration: parseInt(formData.duration),
      });
      
      setSuccess(response.data);
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao agendar');
    } finally {
      setSubmitting(false);
    }
  }

  function resetBooking() {
    setSelectedDate(null);
    setSelectedSlot(null);
    setFormData({ emails: [''], title: '', duration: 60 });
    setSuccess(null);
    setError('');
    setStep(1);
    loadWeekSummary();
  }

  if (loading) {
    return (
      <div className="booking-container">
        <div className="loading">Carregando...</div>
      </div>
    );
  }

  if (error && weekSummary.length === 0) {
    return (
      <div className="booking-container">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="booking-container">
      <div className="booking-header">
        <h1>📅 Agendar Reunião</h1>
        <p className="subtitle">Escolha um horário disponível</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Step 1: Resumo da Semana */}
      {step === 1 && (
        <div className="step-content">
          <h2>Disponibilidade da Semana</h2>
          <p className="week-instruction">Clique em um dia para ver os horários disponíveis</p>
          
          <div className="week-grid">
            {weekSummary.map(day => (
              <div 
                key={day.date} 
                className="week-day"
                onClick={() => handleSelectDate(day)}
              >
                <div className="day-header">
                  <span className="day-name">{day.dayName}</span>
                  <span className="day-number">{day.dayNumber}</span>
                  <span className="day-month">{day.month}</span>
                </div>
                <div className="day-slots">
                  {day.slots.map((slot, i) => (
                    <div 
                      key={i} 
                      className={`slot-indicator ${slot.status}`}
                      title={`${slot.time} - ${slot.status === 'available' ? 'Disponível' : slot.status === 'occupied' ? 'Ocupado' : 'Passado'}`}
                    >
                      <span className="slot-time">{slot.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="legend">
            <span className="legend-item"><span className="dot available"></span> Disponível</span>
            <span className="legend-item"><span className="dot occupied"></span> Ocupado</span>
            <span className="legend-item"><span className="dot past"></span> Passado</span>
          </div>
        </div>
      )}

      {/* Step 2: Seleção de Horário */}
      {step === 2 && (
        <div className="step-content">
          <button className="back-btn" onClick={() => setStep(1)}>← Voltar</button>
          <h2>Selecione um horário</h2>
          <p className="selected-date">
            {selectedDate && format(parseISO(selectedDate.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </p>
          <div className="slots-grid">
            {slots.length === 0 ? (
              <p>Nenhum horário disponível</p>
            ) : (
              slots.map(slot => (
                <button
                  key={slot.start}
                  className="slot-btn"
                  onClick={() => handleSelectSlot(slot)}
                >
                  {slot.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Step 3: Formulário */}
      {step === 3 && (
        <div className="step-content">
          <button className="back-btn" onClick={() => setStep(2)}>← Voltar</button>
          <h2>Detalhes da Reunião</h2>
          <p className="booking-summary">
            {selectedDate && format(parseISO(selectedDate.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
            {' às '}{selectedSlot?.label}
          </p>
          
          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label htmlFor="title">Título da reunião (opcional)</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Ex: Reunião de alinhamento"
              />
            </div>

            <div className="form-group">
              <label>Duração</label>
              <div className="duration-options">
                <label className={`duration-option ${formData.duration === 30 ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="duration"
                    value={30}
                    checked={formData.duration === 30}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration: 30 }))}
                  />
                  30 minutos
                </label>
                <label className={`duration-option ${formData.duration === 60 ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="duration"
                    value={60}
                    checked={formData.duration === 60}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration: 60 }))}
                  />
                  1 hora
                </label>
              </div>
            </div>

            <div className="form-group">
              <label>E-mails dos participantes</label>
              {formData.emails.map((email, index) => (
                <div key={index} className="email-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(index, e.target.value)}
                    required={index === 0}
                    placeholder="email@exemplo.com"
                  />
                  {formData.emails.length > 1 && (
                    <button 
                      type="button" 
                      className="remove-email-btn"
                      onClick={() => removeEmailField(index)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="add-email-btn" onClick={addEmailField}>
                + Adicionar outro e-mail
              </button>
            </div>

            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting ? 'Agendando...' : 'Confirmar Agendamento'}
            </button>
          </form>
        </div>
      )}

      {/* Step 4: Confirmação */}
      {step === 4 && success && (
        <div className="step-content success-content">
          <div className="success-icon">✅</div>
          <h2>Agendamento Confirmado!</h2>
          <p>{success.message}</p>
          
          <div className="event-details">
            <p><strong>Reunião:</strong> {success.event.summary}</p>
            <p><strong>Data:</strong> {format(parseISO(success.event.start.dateTime), "dd/MM/yyyy 'às' HH:mm")}</p>
            {success.event.meetLink && (
              <p>
                <strong>Link do Meet:</strong>{' '}
                <a href={success.event.meetLink} target="_blank" rel="noopener noreferrer">
                  Acessar reunião
                </a>
              </p>
            )}
          </div>

          <button className="submit-btn" onClick={resetBooking}>
            Fazer Novo Agendamento
          </button>
        </div>
      )}
    </div>
  );
}

export default Booking;
