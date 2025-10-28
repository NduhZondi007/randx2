// src/components/Transfer.jsx
import React, { useState } from "react";
import { useWalletContext } from "./WalletContext";

function Transfer() {
  const { account, transferTokens, status } = useWalletContext();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!recipient || !amount) return;
    await transferTokens(recipient, amount);
    setRecipient("");
    setAmount("");
  };

  return (
    <div>
      <h2>Transfer</h2>
      <form onSubmit={handleSubmit} className="form">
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
        <button className="button" type="submit" disabled={!account}>
          Transfer
        </button>
      </form>

      {status && <div className="message">{status}</div>}
      {!account && (
        <p style={{ color: "var(--color-muted)" }}>
          Connect your wallet first.
        </p>
      )}
    </div>
  );
}

export default Transfer;
