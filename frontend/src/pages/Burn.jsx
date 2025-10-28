import React, { useState } from 'react';
import WalletContext from './WalletContext';
import { useWalletContext } from './WalletContext';
function Burn() {
  const { account, burnTokens, status } = useWalletContext();
  const [amount, setAmount] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount) return;
    await burnTokens(amount);
    setAmount('');
  };

  return (
    <div>
      <h1 className="heading">Burn RandX Tokens</h1>
      <p>Redeem your RandX tokens back to ZAR by burning them.</p>
      <form className="form" onSubmit={handleSubmit}>
        <input
          className="input"
          type="number"
          min="0"
          step="0.0001"
          placeholder="Amount in RANDX"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button className="button" type="submit">Burn</button>
      </form>
      {status && <div className="message">{status}</div>}
      {!account && <p style={{ color: 'var(--color-muted)' }}>Connect your wallet first.</p>}
    </div>
  );
}

export default Burn;