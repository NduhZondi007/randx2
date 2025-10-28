import React, { useState } from 'react';
import useWallet from '../hooks/useWallet';
import { useWalletContext } from './WalletContext';

function Verify() {
  const { account, verifyIdentity, status } = useWalletContext();
  const [address, setAddress] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address) return;
    await verifyIdentity(address);
  };

  return (
    <div>
      <h1 className="heading">Verify Identity</h1>
      <p>Only the contract owner can verify users. Enter the address you wish to verify.</p>
      <form className="form" onSubmit={handleSubmit}>
        <input
          className="input"
          type="text"
          placeholder="0x..."
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <button className="button" type="submit">Verify</button>
      </form>
      {status && <div className="message">{status}</div>}
      {account && (
        <p style={{ color: 'var(--color-muted)', marginTop: '1rem' }}>
          Connected as: {account}
        </p>
      )}
    </div>
  );
}

export default Verify;