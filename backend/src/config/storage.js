const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../../data/config.json');

// Garante que a pasta data existe
const dataDir = path.dirname(DATA_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Configurações padrão
const defaultConfig = {
  tokens: null,
  settings: {
    duration: parseInt(process.env.DEFAULT_DURATION) || 60,
    title: process.env.DEFAULT_TITLE || 'Reunião',
    description: process.env.DEFAULT_DESCRIPTION || 'Reunião agendada via sistema online',
    workStartHour: parseInt(process.env.WORK_START_HOUR) || 9,
    workEndHour: parseInt(process.env.WORK_END_HOUR) || 18,
    timezone: process.env.TIMEZONE || 'America/Sao_Paulo',
  },
};

function loadConfig() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf-8');
      return { ...defaultConfig, ...JSON.parse(data) };
    }
  } catch (e) {
    console.error('Erro ao carregar config:', e);
  }
  return defaultConfig;
}

function saveConfig(config) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(config, null, 2));
}

function getTokens() {
  return loadConfig().tokens;
}

function setTokens(tokens) {
  const config = loadConfig();
  config.tokens = tokens;
  saveConfig(config);
}

function getSettings() {
  return loadConfig().settings;
}

function updateSettings(newSettings) {
  const config = loadConfig();
  config.settings = { ...config.settings, ...newSettings };
  saveConfig(config);
  return config.settings;
}

function isConnected() {
  const tokens = getTokens();
  return tokens && tokens.access_token;
}

module.exports = {
  getTokens,
  setTokens,
  getSettings,
  updateSettings,
  isConnected,
};
