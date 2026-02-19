import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Booking from './pages/Booking';
import Admin from './pages/Admin';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <nav className="nav">
          <Link to="/" className="nav-logo">📅 Agendamento</Link>
          <Link to="/admin" className="nav-link">⚙️ Admin</Link>
        </nav>
        <main className="main">
          <Routes>
            <Route path="/" element={<Booking />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
