import React from 'react';
import { NavLink, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Verify from './pages/Verify';
import Mint from './pages/Mint';
import Transfer from './pages/Transfer';
import Burn from './pages/Burn';

/**
 * The main App component defines the navigation sidebar and sets up
 * client‑side routing for each functional page. The design aims for a
 * luxurious wallet aesthetic: dark background, gold accents and clean
 * typography. Each NavLink uses the 'active' class to highlight the
 * current page.
 */
function App() {
  return (
    <div style={{ display: 'flex' }}>
      <nav className="nav">
        <h2 style={{ color: 'var(--color-primary)', textAlign: 'center', marginBottom: '2rem' }}>RandX Wallet</h2>
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/verify">Verify Identity</NavLink>
        <NavLink to="/mint">Mint</NavLink>
        <NavLink to="/transfer">Transfer</NavLink>
        <NavLink to="/burn">Burn</NavLink>
      </nav>
      <div className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/mint" element={<Mint />} />
          <Route path="/transfer" element={<Transfer />} />
          <Route path="/burn" element={<Burn />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;