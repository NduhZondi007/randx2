import React from 'react';
import useWallet from '../hooks/useWallet';

function Home() {
  const { account, balance, status, connectWallet, refreshBalance } = useWallet();

  return (
    <div>
      <h1 className="heading">Account Overview</h1>
      {!account ? (
        <button className="button" onClick={connectWallet}>Connect Wallet</button>
      ) : (
        <div className="card">
          <p><strong>Connected account:</strong> {account}</p>
          <p><strong>RandX balance:</strong> {balance !== null ? `${balance} RANDX` : '...'} </p>
          <button className="button" onClick={refreshBalance}>Refresh Balance</button>
        </div>
      )}
      {status && <div className="message">{status}</div>}
      <p style={{ marginTop: '2rem', color: 'var(--color-muted)' }}>
        Welcome to the RandX Wallet. Use the navigation on the left to verify your identity,
        mint new tokens, transfer tokens to others, or burn them to redeem ZAR. All
        operations require a connected MetaMask account.
      </p>
    </div>
  );
}

export default Home;