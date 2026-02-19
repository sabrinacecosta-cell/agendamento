import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';

function Admin() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState({ connected: false, settings: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    duration: 60,
    title: '',
    description: '',
    workStartHour: 9,
    workEndHour: 18,
  });

  useEffect(() => {
    loadSettings();
    
    // Verifica parâmetros da URL
    if (searchParams.get('connected') === 'true') {
      setMessage('Google Calendar conectado com sucesso!');
    } else if (searchParams.get('error')) {
      setMessage('Erro ao conectar com Google Calendar');
    }
  }, [searchParams]);

  async function loadSettings() {
    try {
      const response = await api.get('/api/admin/settings');
      setStatus(response.data);
      if (response.data.settings) {
        setFormData(response.data.settings);
      }
    } catch (err) {
      console.error('Erro ao carregar configurações:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      await api.put('/api/admin/settings', formData);
      setMessage('Configurações salvas com sucesso!');
    } catch (err) {
      setMessage('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  }

  function handleConnect() {
    window.location.href = 'http://localhost:3001/auth/google';
  }

  async function handleDisconnect() {
    if (!confirm('Deseja desconectar o Google Calendar?')) return;
    
    try {
      await api.post('/auth/disconnect');
      setStatus(prev => ({ ...prev, connected: false }));
      setMessage('Google Calendar desconectado');
    } catch (err) {
      setMessage('Erro ao desconectar');
    }
  }

  if (loading) {
    return (
      <div className="admin-container">
        <div className="loading">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <h1>⚙️ Configurações</h1>

      {message && (
        <div className={`message ${message.includes('sucesso') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      {/* Status da Conexão */}
      <div className="config-section">
        <h2>Conexão com Google Calendar</h2>
        <div className="connection-status">
          <span className={`status-badge ${status.connected ? 'connected' : 'disconnected'}`}>
            {status.connected ? '✓ Conectado' : '✗ Não conectado'}
          </span>
          {status.connected ? (
            <button className="btn-disconnect" onClick={handleDisconnect}>
              Desconectar
            </button>
          ) : (
            <button className="btn-connect" onClick={handleConnect}>
              Conectar Google Calendar
            </button>
          )}
        </div>
      </div>

      {/* Configurações */}
      <form onSubmit={handleSave} className="config-section">
        <h2>Configurações de Agendamento</h2>

        <div className="form-group">
          <label htmlFor="duration">Duração da reunião</label>
          <select
            id="duration"
            name="duration"
            value={formData.duration}
            onChange={handleInputChange}
          >
            <option value={30}>30 minutos</option>
            <option value={60}>60 minutos</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="title">Título padrão da reunião</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Ex: Reunião"
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Descrição padrão</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={3}
            placeholder="Descrição que aparecerá no evento"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="workStartHour">Início do expediente</label>
            <select
              id="workStartHour"
              name="workStartHour"
              value={formData.workStartHour}
              onChange={handleInputChange}
            >
              {[...Array(24)].map((_, i) => (
                <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="workEndHour">Fim do expediente</label>
            <select
              id="workEndHour"
              name="workEndHour"
              value={formData.workEndHour}
              onChange={handleInputChange}
            >
              {[...Array(24)].map((_, i) => (
                <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="btn-save" disabled={saving}>
          {saving ? 'Salvando...' : 'Salvar Configurações'}
        </button>
      </form>

      {/* Link Público */}
      <div className="config-section">
        <h2>Link Público de Agendamento</h2>
        <p>Compartilhe este link para que as pessoas possam agendar reuniões com você:</p>
        <div className="public-link">
          <input
            type="text"
            readOnly
            value="http://localhost:5173/"
            onClick={(e) => e.target.select()}
          />
          <button onClick={() => navigator.clipboard.writeText('http://localhost:5173/')}>
            Copiar
          </button>
        </div>
      </div>
    </div>
  );
}

export default Admin;
