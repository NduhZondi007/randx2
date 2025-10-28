import React from 'react';
import { useWalletContext } from './WalletContext';

function Home() {
  const { account, balance, status, connectWallet, refreshBalance } = useWalletContext();

  // Define the click handler separately for clarity
  const handleRefreshClick = (event) => {
    // Prevent the event object from being passed to refreshBalance
    // event.preventDefault(); // Optional, usually not needed for button onClick
    console.log("[Home] Refresh button clicked.");
    refreshBalance(); // Call without arguments
  };


  return (
    <div>
      <h1 className="heading">Account Overview</h1>
      {!account ? (
        <button className="button" onClick={connectWallet}>Connect Wallet</button>
      ) : (
        <div className="card">
          <p><strong>Connected account:</strong> <code className="text-sm break-all">{account}</code></p> {/* Added code block for address */}
          <p><strong>RandX balance:</strong> {balance !== null ? `${balance} RANDX` : 'Loading...'} </p> {/* Changed '...' to 'Loading...' */}
          {/* Updated onClick handler */}
          <button className="button" onClick={handleRefreshClick}>Refresh Balance</button>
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
