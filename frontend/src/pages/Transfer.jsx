import React, { useState } from 'react';
import useWallet from '../hooks/useWallet';

function Transfer() {
  const { account, transferTokens, status } = useWallet();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!recipient || !amount) return;
    await transferTokens(recipient, amount);
    setRecipient('');
    setAmount('');
  };

  return (
    <div>
      <h1 className="heading">Transfer RandX Tokens</h1>
      <p>Send tokens to another verified user. Enter their address and the amount.</p>
      <form className="form" onSubmit={handleSubmit}>
        <input
          className="input"
          type="text"
          placeholder="Recipient address (0x...)"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
        />
        <input
          className="input"
          type="number"
          min="0"
          step="0.0001"
          placeholder="Amount in RANDX"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button className="button" type="submit">Transfer</button>
      </form>
      {status && <div className="message">{status}</div>}
      {!account && <p style={{ color: 'var(--color-muted)' }}>Connect your wallet first.</p>}
    </div>
  );
}

export default Transfer;