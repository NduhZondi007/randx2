import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { IDENTITY_CONTRACT_ADDRESS, TOKEN_CONTRACT_ADDRESS } from '../contracts/addresses';
import RandXIdentityRegistry from '../contracts/RandXIdentityRegistry.json';
import RandXToken from '../contracts/RandXToken.json';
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
import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { IDENTITY_CONTRACT_ADDRESS, TOKEN_CONTRACT_ADDRESS } from '../contracts/addresses';
import RandXIdentityRegistry from '../contracts/RandXIdentityRegistry.json';
import RandXToken from '../contracts/RandXToken.json';

export default function useWallet() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [identityContract, setIdentityContract] = useState(null);
  const [tokenContract, setTokenContract] = useState(null);
  const [balance, setBalance] = useState(null);
  const [status, setStatus] = useState('');
  const [chainId, setChainId] = useState(null);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setStatus('MetaMask not detected. Please install MetaMask.');
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (!accounts || accounts.length === 0) {
        setStatus('No accounts returned by wallet');
        return;
      }
      const selectedAccount = accounts[0];
      setAccount(selectedAccount);

      const prov = new ethers.providers.Web3Provider(window.ethereum);
      setProvider(prov);
      const signerInstance = prov.getSigner();
      setSigner(signerInstance);

      try {
        const net = await prov.getNetwork();
        setChainId(net?.chainId ?? null);
      } catch (e) {
        console.warn('Failed to read network', e);
      }

      // Basic address sanity check
      if (!ethers.utils.isAddress(IDENTITY_CONTRACT_ADDRESS) || !ethers.utils.isAddress(TOKEN_CONTRACT_ADDRESS)) {
        setStatus('Invalid contract address configuration.');
        return;
      }

      // Ensure contract code exists at provided addresses on the current network
      try {
        const [idCode, tokenCode] = await Promise.all([
          prov.getCode(IDENTITY_CONTRACT_ADDRESS),
          prov.getCode(TOKEN_CONTRACT_ADDRESS)
        ]);
        if (!idCode || idCode === '0x') {
          setStatus('No identity contract at address on this network.');
          return;
        }
        if (!tokenCode || tokenCode === '0x') {
          setStatus('No token contract at address on this network.');
          return;
        }
      } catch (codeErr) {
        console.error(codeErr);
        setStatus('Failed to verify contract code on network.');
        return;
      }

      if (
        typeof IDENTITY_CONTRACT_ADDRESS === 'string' &&
        typeof TOKEN_CONTRACT_ADDRESS === 'string' &&
        IDENTITY_CONTRACT_ADDRESS.toLowerCase() === TOKEN_CONTRACT_ADDRESS.toLowerCase()
      ) {
        setStatus('Identity and Token addresses are identical. Please fix configuration.');
      }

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

      // Fetch initial balance (do not fail the whole connect on error)
      try {
        const bal = await token.balanceOf(selectedAccount);
        setBalance(ethers.utils.formatEther(bal));
      } catch (balErr) {
        console.error(balErr);
        setStatus('Connected. Failed to fetch balance (check token address/network).');
      }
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

  const verifyIdentity = useCallback(
    async (userAddress) => {
      if (!identityContract || !signer) {
        setStatus('Connect wallet first');
        return;
      }
      try {
        setStatus('Submitting verification transaction...');
        const tx = await identityContract.confirmIdentity(userAddress);
        await tx.wait();
        setStatus('Identity verified');
      } catch (err) {
        console.error(err);
        setStatus(err?.reason || err?.data?.message || err?.message || 'Verification failed');
      }
    },
    [identityContract, signer]
  );

  const mintTokens = useCallback(
    async (amount) => {
      if (!tokenContract || !account) {
        setStatus('Connect wallet first');
        return;
      }
      try {
        const wei = ethers.utils.parseEther(amount);
        setStatus('Minting tokens...');
        const tx = await tokenContract.mint(account, wei);
        await tx.wait();
        setStatus('Tokens minted successfully');
        await refreshBalance();
      } catch (err) {
        console.error(err);
        setStatus(err?.reason || err?.data?.message || err?.message || 'Mint failed');
      }
    },
    [tokenContract, account, refreshBalance]
  );

  const transferTokens = useCallback(
    async (recipient, amount) => {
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
        setStatus(err?.reason || err?.data?.message || err?.message || 'Transfer failed');
      }
    },
    [tokenContract, account, refreshBalance]
  );

  const burnTokens = useCallback(
    async (amount) => {
      if (!tokenContract || !account) {
        setStatus('Connect wallet first');
        return;
      }
      try {
        const wei = ethers.utils.parseEther(amount);
        setStatus('Burning tokens...');
        const tx = await tokenContract.burn(account, wei);
        await tx.wait();
        setStatus('Tokens burned successfully');
        await refreshBalance();
      } catch (err) {
        console.error(err);
        setStatus(err?.reason || err?.data?.message || err?.message || 'Burn failed');
      }
    },
    [tokenContract, account, refreshBalance]
  );

  // Initial and reactive balance refresh
  useEffect(() => {
    if (tokenContract && account) {
      refreshBalance();
    }
  }, [tokenContract, account, refreshBalance]);

  // Wallet event listeners
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accs) => {
      if (!accs || accs.length === 0) {
        setAccount(null);
        setBalance(null);
        setStatus('Wallet disconnected');
        return;
      }
      setAccount(accs[0]);
      setStatus('Account changed');
    };
    const handleChainChanged = (hexId) => {
      try {
        const id = typeof hexId === 'string' ? parseInt(hexId, 16) : hexId;
        setChainId(id);
      } catch {}
      setStatus('Network changed');
      setProvider(null);
      setSigner(null);
      setIdentityContract(null);
      setTokenContract(null);
      // Reconnect to ensure contracts are re-bound to new network
      connectWallet();
    };
    const handleDisconnect = () => {
      setStatus('Disconnected from wallet');
      setAccount(null);
      setBalance(null);
      setProvider(null);
      setSigner(null);
      setIdentityContract(null);
      setTokenContract(null);
      setChainId(null);
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    window.ethereum.on('disconnect', handleDisconnect);
    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
      window.ethereum.removeListener('disconnect', handleDisconnect);
    };
  }, [connectWallet]);

  // Refresh balance on new blocks when connected
  useEffect(() => {
    if (!provider || !account || !tokenContract) return;
    const onBlock = () => {
      refreshBalance();
    };
    provider.on('block', onBlock);
    return () => {
      provider.off('block', onBlock);
    };
  }, [provider, account, tokenContract, refreshBalance]);

  return {
    account,
    balance,
    status,
    connectWallet,
    verifyIdentity,
    mintTokens,
    transferTokens,
    burnTokens,
    refreshBalance,
    provider,
    signer,
    chainId,
  };
}
