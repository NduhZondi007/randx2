import React, { useState } from 'react';
import useWallet from '../hooks/useWallet';
import { useWalletContext } from './WalletContext';

function Mint() {
  const { account, mintTokens, status } = useWalletContext();
  const [amount, setAmount] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount) return;
    await mintTokens(amount);
    setAmount('');
  };

  return (
    <div>
      <h1 className="heading">Mint RandX Tokens</h1>
      <p>
        Enter the amount of RandX tokens you wish to mint. You must be a verified user. Each
        token represents 1 ZAR (South African Rand).
      </p>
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
        <button className="button" type="submit">Mint</button>
      </form>
      {status && <div className="message">{status}</div>}
      {!account && <p style={{ color: 'var(--color-muted)' }}>Connect your wallet first.</p>}
    </div>
  );
}

export default Mint;