import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { IDENTITY_CONTRACT_ADDRESS, TOKEN_CONTRACT_ADDRESS } from '../contracts/addresses';
import RandXIdentityRegistry from '../contracts/RandXIdentityRegistry.json';
import RandXToken from '../contracts/RandXToken.json';
784596  
export default function useWallet() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [identityContract, setIdentityContract] = useState(null);
  const [tokenContract, setTokenContract] = useState(null);
  const [balance, setBalance] = useState(null);
  const [status, setStatus] = useState('');

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setStatus('MetaMask not detected. Please install MetaMask.');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const selectedAccount = accounts[0];
      setAccount(selectedAccount);
      const prov = new ethers.providers.Web3Provider(window.ethereum);
      setProvider(prov);
      const signerInstance = prov.getSigner();
      setSigner(signerInstance);

      // Instantiate contracts
      const identity = new ethers.Contract(
        IDENTITY_CONTRACT_ADDRESS,
        RandXIdentityRegistry.abi,
        signerInstance
      );
      const token = new ethers.Contract(
        TOKEN_CONTRACT_ADDRESS,
        RandXToken.abi,
        signerInstance
      );
      setIdentityContract(identity);
      setTokenContract(token);
      setStatus('Wallet connected');

      // Fetch initial balance
      const bal = await token.balanceOf(selectedAccount);
      setBalance(ethers.utils.formatEther(bal));
    } catch (err) {
      console.error(err);
      setStatus('Failed to connect wallet');
    }
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!tokenContract || !account) return;
    try {
      const bal = await tokenContract.balanceOf(account);
      setBalance(ethers.utils.formatEther(bal));
    } catch (err) {
      console.error(err);
    }
  }, [tokenContract, account]);

  const verifyIdentity = useCallback(async (userAddress) => {
    if (!identityContract || !signer) {
      setStatus('Connect wallet first');
      return;
    }
    try {
      setStatus('Submitting verification transaction...');
      const tx = await identityContract.verifyIdentity(userAddress);
      await tx.wait();
      setStatus('Identity verified');
    } catch (err) {
      console.error(err);
      setStatus(err.reason || 'Verification failed');
    }
  }, [identityContract, signer]);

  const mintTokens = useCallback(async (amount) => {
    if (!tokenContract || !account) {
      setStatus('Connect wallet first');
      return;
    }
    try {
      const wei = ethers.utils.parseEther(amount);
      setStatus('Minting tokens...');
      const tx = await tokenContract.mint(wei);
      await tx.wait();
      setStatus('Tokens minted successfully');
      await refreshBalance();
    } catch (err) {
      console.error(err);
      setStatus(err.reason || 'Mint failed');
    }
  }, [tokenContract, account, refreshBalance]);

  const transferTokens = useCallback(async (recipient, amount) => {
    if (!tokenContract || !account) {
      setStatus('Connect wallet first');
      return;
    }
    try {
      const wei = ethers.utils.parseEther(amount);
      setStatus('Transferring tokens...');
      const tx = await tokenContract.transfer(recipient, wei);
      await tx.wait();
      setStatus('Transfer successful');
      await refreshBalance();
    } catch (err) {
      console.error(err);
      setStatus(err.reason || 'Transfer failed');
    }
  }, [tokenContract, account, refreshBalance]);

  const burnTokens = useCallback(async (amount) => {
    if (!tokenContract || !account) {
      setStatus('Connect wallet first');
      return;
    }
    try {
      const wei = ethers.utils.parseEther(amount);
      setStatus('Burning tokens...');
      const tx = await tokenContract.burn(wei);
      await tx.wait();
      setStatus('Tokens burned successfully');
      await refreshBalance();
    } catch (err) {
      console.error(err);
      setStatus(err.reason || 'Burn failed');
    }
  }, [tokenContract, account, refreshBalance]);

  useEffect(() => {
    if (tokenContract && account) {
      refreshBalance();
    }
  }, [tokenContract, account, refreshBalance]);

  return {
    account,
    balance,
    status,
    connectWallet,
    verifyIdentity,
    mintTokens,
    transferTokens,
    burnTokens,
    refreshBalance
  };
}