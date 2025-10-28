import React, { useState, useEffect, useCallback, useRef } from "react"; // Added this line
import { ethers } from "ethers";
import {
  IDENTITY_CONTRACT_ADDRESS,
  TOKEN_CONTRACT_ADDRESS,
} from "../contracts/addresses";
// Import the full JSON object using default import
import RandXIdentityRegistryJSON from "../contracts/RandXIdentityRegistry.json";
import RandXTokenJSON from "../contracts/RandXToken.json";


// Minimal ERC-20 surface we rely on
const ERC20_MIN_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

const toErrMsg =
  (err) =>
    err?.reason ||
    err?.error?.message ||
    err?.data?.message ||
    err?.message ||
    "Unknown error";

async function assertHasCode(provider, address, label) {
    console.log(`[AssertCode V9] Checking code at ${label} (${address})`); // Added log
    const code = await provider.getCode(address);
    if (!code || code === "0x") {
        const net = await provider.getNetwork();
        const chainId = net?.chainId ?? "unknown";
        console.error(`[AssertCode V9] No code found at ${label} (${address}) on chainId=${chainId}`); // Added log
        throw new Error(
            `No contract code at ${label} (${address}) on current chainId=${chainId}. Check address & selected network.`
        );
    }
    console.log(`[AssertCode V9] Code found at ${label} (${address})`); // Added log
}


export default function useWallet() {
    const [account, setAccount] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [identityContract, setIdentityContract] = useState(null);
    const [tokenContract, setTokenContract] = useState(null);
    const [balance, setBalance] = useState(null);
    const [status, setStatus] = useState("");
    const tokenDecimalsRef = useRef(18);

    // Access the ABI array from the default import
    const RandXIdentityABI = RandXIdentityRegistryJSON.abi;
    const RandXTokenABI = RandXTokenJSON.abi;


    const initContracts = useCallback(
        async (prov, sgnr) => {
          let idc = null;
          let tok = null;

          const identityAddress = IDENTITY_CONTRACT_ADDRESS;
          const tokenAddress = TOKEN_CONTRACT_ADDRESS;

          console.log(`[Init V9] Attempting to initialize contracts. ID: ${identityAddress}, Token: ${tokenAddress}`);

          try {
            if (!prov || !sgnr) {
                console.log("[Init V9] Provider or signer missing.");
                return { idc: null, tok: null };
            }
             console.log("[Init V9] Using Provider:", prov);
             console.log("[Init V9] Using Signer:", sgnr);

            await assertHasCode(prov, identityAddress, "IDENTITY_CONTRACT_ADDRESS");
            await assertHasCode(prov, tokenAddress, "TOKEN_CONTRACT_ADDRESS");
            console.log("[Init V9] Contract code asserted successfully.");

            // Initialize Identity Contract
            if (!RandXIdentityABI || !Array.isArray(RandXIdentityABI)) { // Added array check
                 console.error("[Init V9] RandXIdentity ABI array not found or invalid.");
                 setStatus("Contract setup failed: Identity ABI missing or invalid.");
                 return { idc: null, tok: null };
            }
            try {
                idc = new ethers.Contract( identityAddress, RandXIdentityABI, sgnr );
                if (!idc || !idc.address) throw new Error("Identity Contract object invalid after creation.");
                console.log("[Init V9] Identity Contract instantiated:", idc);
            } catch (e) {
                console.error("[Init V9] Failed to instantiate Identity Contract:", e);
                setStatus(`Contract Error (Identity): ${toErrMsg(e)}`);
                idc = null; // Ensure idc is null on failure
            }

            // Initialize Token Contract
            if (!RandXTokenABI || !Array.isArray(RandXTokenABI)) { // Added array check
                console.error("[Init V9] RandXToken ABI array not found or invalid.");
                setStatus("Contract setup failed: Token ABI missing or invalid.");
                return { idc: idc, tok: null }; // Return potentially valid idc
            }

            try {
                console.log("[Init V9] Attempting Token Contract instantiation (Direct Full ABI)...");
                tok = new ethers.Contract(tokenAddress, RandXTokenABI, sgnr);
                 console.log("[Init V9] Token Contract (Direct Full ABI) object created:", tok);
                 // Check immediately after creation
                 if (!tok || !tok.address) throw new Error("Token Contract object invalid after creation (missing address).");
                 if (typeof tok.balanceOf !== 'function') throw new Error("Token Contract object invalid after creation (missing balanceOf).");

            } catch (e) {
                console.warn(`[Init V9] Failed (Direct Full ABI): ${toErrMsg(e)}. Retrying with minimal ABI.`);
                 tok = null; // Reset tok before fallback
                try {
                   console.log("[Init V9] Attempting Token Contract instantiation (Minimal ABI)...");
                   tok = new ethers.Contract(tokenAddress, ERC20_MIN_ABI, sgnr);
                    console.log("[Init V9] Token Contract (Minimal ABI) object created:", tok);
                   // Check immediately after creation
                   if (!tok || !tok.address) throw new Error("Token Contract object invalid after creation - fallback (missing address).");
                   if (typeof tok.balanceOf !== 'function') throw new Error("Token Contract object invalid after creation - fallback (missing balanceOf).");

                } catch (e2) {
                   console.error(`[Init V9] Failed (Minimal ABI): ${toErrMsg(e2)}. Tok is null.`);
                   setStatus(`Contract Error (Token Fallback): ${toErrMsg(e2)}`);
                   tok = null; // Ensure tok is null on final failure
                   // Return potentially valid idc
                   return { idc: idc, tok: null };
                }
            }

            // Final check just before fetching decimals
            if (!tok || typeof tok.balanceOf !== 'function' || !tok.address) {
                 console.error(`[Init V9] FINAL CHECK FAILED before decimals. tok: `, tok, `Address: ${tok?.address}, Has BalanceOf: ${typeof tok?.balanceOf}`);
                 setStatus(`Contract initialization failed unexpectedly after instantiation attempts.`);
                 tok = null; // Ensure tok is null
                 return { idc: idc, tok: null }; // Return potentially valid idc
            }

            console.log("[Init V9] Token Contract Successfully Initialized:", {
              address: tok.address,
              hasBalanceOf: typeof tok.balanceOf === 'function',
            });

            // Cache decimals
            try {
              const d = await (tok.callStatic?.decimals ? tok.callStatic.decimals() : tok.decimals());
              tokenDecimalsRef.current = typeof d === "number" ? d : d?.toNumber?.() ?? 18;
              console.log("[Init V9] Fetched decimals:", tokenDecimalsRef.current);
            } catch (e) {
              console.warn("[Init V9] Could not fetch token decimals, defaulting to 18:", e);
              tokenDecimalsRef.current = 18;
            }
          } catch (e) {
             console.error("[Init V9] General error during initContracts (Top Level):", e);
             setStatus(`Contract initialization failed: ${toErrMsg(e)}`);
             // Ensure state is cleared on top-level failure
             setIdentityContract(null);
             setTokenContract(null);
             return { idc: null, tok: null };
          }

          console.log("[Init V9] Setting contract state.");
          setIdentityContract(idc);
          setTokenContract(tok);
          console.log("[Init V9] Returning contracts.", { idc: idc ? 'Exists':'Null', tok: tok ? 'Exists':'Null' });
          return { idc, tok };
        },
        [RandXIdentityABI, RandXTokenABI] // Keep ABIs as dependencies
      );


    const refreshBalance = useCallback(
        async (arg) => {
            console.log("[RefreshBalance V9] Called. Arg:", arg, "State token:", tokenContract ? 'Exists':'Null', "Account:", account);

            const isPotentialEvent = typeof arg === 'object' && arg !== null && typeof arg.preventDefault === 'function';
            const explicitToken = (arg && arg.address && typeof arg.balanceOf === 'function' && !isPotentialEvent) ? arg : null;

            if (arg && !explicitToken && !isPotentialEvent) {
                console.warn("[RefreshBalance V9] Received an unexpected argument:", arg);
            }
             if (isPotentialEvent) {
                console.warn("[RefreshBalance V9] Received a potential event object, ignoring it.");
             }

            const t = explicitToken ?? tokenContract;

            if (!account) {
                console.log("[RefreshBalance V9] Exiting: No account connected.");
                return;
            }
            if (!t) {
                console.log("[RefreshBalance V9] Exiting: Token contract instance is not available (null).");
                setStatus("Token contract not initialized. Cannot refresh balance.");
                return;
            }
            if (!t.address || typeof t.balanceOf !== 'function') {
                const errMsg = `Token Contract object is invalid right before use. Address: ${t?.address}, Has BalanceOf: ${typeof t?.balanceOf === 'function'}`;
                console.error("[RefreshBalance V9] FATAL error:", errMsg, "Token object:", t);
                setStatus(`Failed: Invalid Token Contract state. Check initialization.`);
                return;
            }

            console.log(`[RefreshBalance V9] Calling balanceOf(${account}) on ${t.address}`);
            try {
                // Use callStatic for view functions for robustness if available
                const raw = await (t.callStatic?.balanceOf ? t.callStatic.balanceOf(account) : t.balanceOf(account));
                console.log("[RefreshBalance V9] balanceOf raw result:", raw);
                const formatted = ethers.utils.formatUnits(raw, tokenDecimalsRef.current);
                console.log("[RefreshBalance V9] Formatted balance:", formatted);
                setBalance(formatted);
                setStatus(""); // Clear status on success
            } catch (err) {
                console.error("[RefreshBalance V9] Error during balanceOf call:", err);
                setStatus(`Failed to refresh balance: ${toErrMsg(err)}.`);
            }
        },
        [tokenContract, account] // Keep dependencies
    );

    // connectWallet remains the same as V8
     const connectWallet = useCallback(async () => {
         console.log("[ConnectWallet V9] Attempting connection...");
        try {
          if (!window?.ethereum) {
            setStatus("No wallet provider found (install MetaMask?)");
            console.log("[ConnectWallet V9] No ethereum provider found.");
            return;
          }

          const prov = new ethers.providers.Web3Provider(window.ethereum, "any");
          await prov.send("eth_requestAccounts", []);
          const sgnr = prov.getSigner();
          const addr = await sgnr.getAddress();
          console.log("[ConnectWallet V9] Provider, signer, address obtained:", addr);

          setProvider(prov);
          setSigner(sgnr);
          setAccount(addr);
          setStatus("Wallet connected. Initializing contracts...");
          console.log("[ConnectWallet V9] State updated. Calling initContracts...");

          const { idc, tok } = await initContracts(prov, sgnr);
          console.log("[ConnectWallet V9] initContracts returned:", { idc: idc ? 'Exists':'Null', tok: tok ? 'Exists':'Null' });

          if (tok && tok.address) {
            console.log("[ConnectWallet V9] Token contract looks valid, calling refreshBalance...");
            setStatus("Contracts initialized. Refreshing balance...");
            await refreshBalance(tok); // Pass valid token
          } else {
            console.error("[ConnectWallet V9] Token contract init failed.");
            // Status should be set within initContracts on failure, but add fallback
            if (!status || status.startsWith("Wallet connected")) {
                setStatus("Wallet connected, but contract initialization failed. See console.");
            }
          }

        } catch (err) {
          console.error("[ConnectWallet V9] Error during connection/initialization:", err);
          setStatus(`Failed to connect wallet: ${toErrMsg(err)}`);
          // Clear all state on error
          setAccount(null); setTokenContract(null); setIdentityContract(null); setBalance(null); setProvider(null); setSigner(null);
        }
      }, [initContracts, refreshBalance, status]); // Keep dependencies

    // verifyIdentity remains the same as V8
     const verifyIdentity = useCallback(
        async (userAddress) => {
          console.log("[VerifyIdentity V9] Called with address:", userAddress);
          if (!identityContract || !identityContract.address) {
            setStatus("Identity contract not ready or invalid.");
            console.error("[VerifyIdentity V9] Identity contract not ready or invalid:", identityContract);
            return;
          }
           if (!ethers.utils.isAddress(userAddress)) {
                 setStatus(`Invalid address to verify: ${userAddress}`);
                 console.error("[VerifyIdentity V9] Invalid user address provided.");
                 return;
            }
          try {
            setStatus("Submitting verification transaction...");
            const tx = await identityContract.confirmIdentity(userAddress);
            console.log("[VerifyIdentity V9] Transaction sent:", tx.hash);
            await tx.wait();
            console.log("[VerifyIdentity V9] Transaction confirmed.");
            setStatus("Identity confirmed ✅");
          } catch (err) {
            console.error("[VerifyIdentity V9] Error:", err);
            setStatus(`Verification failed: ${toErrMsg(err)}`);
          }
        },
        [identityContract]
      );

      // parseAmount remains the same as V8
      const parseAmount = (amount) => {
          try {
              const amountStr = String(amount).trim();
              if (!amountStr) throw new Error("Amount is empty");
               if (isNaN(parseFloat(amountStr)) || !isFinite(amountStr)) {
                   throw new Error("Invalid number format");
               }
              console.log(`[ParseAmount V9] Parsing "${amountStr}" with ${tokenDecimalsRef.current} decimals`);
              return ethers.utils.parseUnits(amountStr, tokenDecimalsRef.current);
          } catch (e) {
              console.error(`[ParseAmount V9] Failed to parse "${amount}" with decimals ${tokenDecimalsRef.current}:`, e);
              setStatus(`Invalid amount: ${amount}. ${e.message}`);
              return null;
          }
      }

      // feature remains the same as V8
      const feature = (t, name) =>
        (t && typeof t[name] === 'function') ? t[name].bind(t) : null;

      // mintTokens remains the same as V8
      const mintTokens = useCallback(
        async (amount) => {
            console.log("[MintTokens V9] Called with amount:", amount);
          if (!account || !tokenContract || !tokenContract.address) {
            setStatus("Wallet or Token contract not ready.");
            console.error("[MintTokens V9] Wallet/Contract not ready.", { account, tokenContract });
            return;
          }

          const mint = feature(tokenContract, "mint");
          if (!mint) {
            setStatus("Mint is not available on this token");
            console.error("[MintTokens V9] Mint function not found on contract.");
            return;
          }
          const wei = parseAmount(amount);
          if (wei === null) return;

          try {
            setStatus("Minting tokens...");
             // Changed: RandXToken.sol `mint` function takes `to` and `amount`
            const tx = await mint(account, wei); // Pass account as the recipient
            console.log("[MintTokens V9] Transaction sent:", tx.hash);
            await tx.wait();
            console.log("[MintTokens V9] Transaction confirmed.");
            setStatus("Minted ✅");
            await refreshBalance();
          } catch (err) {
            console.error("[MintTokens V9] Error:", err);
            setStatus(`Mint failed: ${toErrMsg(err)}`);
          }
        },
        [tokenContract, account, refreshBalance]
      );

      // transferTokens remains the same as V8
      const transferTokens = useCallback(
        async (to, amount) => {
           console.log("[TransferTokens V9] Called with to:", to, "amount:", amount);
          if (!account || !tokenContract || !tokenContract.address) {
            setStatus("Wallet or Token contract not ready.");
            console.error("[TransferTokens V9] Wallet/Contract not ready.", { account, tokenContract });
            return;
          }
            if (!ethers.utils.isAddress(to)) {
                 setStatus(`Invalid recipient address: ${to}`);
                 console.error("[TransferTokens V9] Invalid recipient address provided.");
                 return;
            }
          const wei = parseAmount(amount);
           if (wei === null) return;
          try {
            setStatus("Transferring...");
            const tx = await tokenContract.transfer(to, wei);
             console.log("[TransferTokens V9] Transaction sent:", tx.hash);
            await tx.wait();
             console.log("[TransferTokens V9] Transaction confirmed.");
            setStatus("Transfer complete ✅");
            await refreshBalance();
          } catch (err) {
            console.error("[TransferTokens V9] Error:", err);
            setStatus(`Transfer failed: ${toErrMsg(err)}`);
          }
        },
        [tokenContract, account, refreshBalance]
      );

      // burnTokens remains the same as V8
      const burnTokens = useCallback(
        async (amount) => {
          console.log("[BurnTokens V9] Called with amount:", amount);
          if (!account || !tokenContract || !tokenContract.address) {
            setStatus("Wallet or Token contract not ready.");
             console.error("[BurnTokens V9] Wallet/Contract not ready.", { account, tokenContract });
            return;
          }
          let burnTxFunction = feature(tokenContract, "burn");
          let useBurnFrom = false;
          // RandXToken.sol `burn` function takes `from` and `amount`. No `burnFrom` exists.
          if (!burnTxFunction) {
              // Removed burnFrom check as it doesn't exist in the provided contract
              setStatus("Burn function is not available on this token");
              console.error("[BurnTokens V9] Burn function not found.");
              return;
          }
           const wei = parseAmount(amount);
           if (wei === null) return;
          try {
             setStatus(`Burning...`); // Simplified status message
             // RandXToken.sol `burn` takes `from` and `amount`
             const tx = await burnTxFunction(account, wei); // Call with account as `from`
             console.log(`[BurnTokens V9] burn Tx sent:`, tx.hash);
            await tx.wait();
             console.log(`[BurnTokens V9] burn Tx confirmed.`);
            setStatus("Burned ✅");
            await refreshBalance();
          } catch (err) {
            console.error(`[BurnTokens V9] burn Error:`, err);
            setStatus(`Burn failed: ${toErrMsg(err)}`);
          }
        },
        [tokenContract, account, refreshBalance]
      );

    // useEffect hooks remain the same as V8
    // Secondary refresh effect
      useEffect(() => {
        if (tokenContract && tokenContract.address && account) {
          console.log("[useEffect Secondary Refresh V9] Conditions met, calling refreshBalance.");
          refreshBalance(); // Call without arguments
        } else {
             console.log("[useEffect Secondary Refresh V9] Conditions not met.", { hasTokenContract: !!tokenContract, hasAddress: !!tokenContract?.address, hasAccount: !!account });
        }
      }, [tokenContract, account, refreshBalance]);

      // Wallet event listeners effect
      useEffect(() => {
        const eth = window?.ethereum;
        if (!eth) {
          console.log("[useEffect Events V9] No ethereum provider.");
          return;
        }

        const onAccountsChanged = async (accs) => {
          console.log("[Event V9] accountsChanged:", accs);
           try {
            if (accs && accs[0]) {
              const prov = new ethers.providers.Web3Provider(eth, "any");
              const sgnr = prov.getSigner();
              const newAddr = accs[0];
              console.log("[Event V9] accountsChanged - New account:", newAddr);
              setProvider(prov); setSigner(sgnr); setAccount(newAddr);
              setStatus("Account changed. Re-initializing...");
              const { idc, tok } = await initContracts(prov, sgnr);
              if (tok && tok.address) {
                 setStatus("Contracts re-initialized. Refreshing...");
                await refreshBalance(tok); // Pass valid token
              } else {
                  console.error("[Event V9] accountsChanged - Contract re-init failed.");
                  setStatus("Account changed, contract re-init failed.");
              }
            } else {
                 console.log("[Event V9] accountsChanged - Disconnected.");
                 setAccount(null); setBalance(null); setTokenContract(null); setIdentityContract(null); setProvider(null); setSigner(null);
                 setStatus("Wallet disconnected");
             }
           } catch (err) {
                console.error("[Event V9] accountsChanged handler error:", err);
                setStatus(`Account change failed: ${toErrMsg(err)}`);
           }
        };

        const onChainChanged = (chainIdHex) => {
          console.log("[Event V9] chainChanged:", chainIdHex);
           console.log("[Event V9] Reloading page due to chain change.");
           window.location.reload();
        };

        console.log("[useEffect Events V9] Adding listeners.");
        eth.on("accountsChanged", onAccountsChanged);
        eth.on("chainChanged", onChainChanged);

        return () => {
          console.log("[Cleanup V9] Removing wallet event listeners.");
           // Check if removeListener exists before calling
          if (eth.removeListener) {
              eth.removeListener("accountsChanged", onAccountsChanged);
              eth.removeListener("chainChanged", onChainChanged);
          } else if (eth.off) { // Some providers use 'off'
              eth.off("accountsChanged", onAccountsChanged);
              eth.off("chainChanged", onChainChanged);
          }
        };
      }, [initContracts, refreshBalance]); // Keep dependencies

      // Transfer event listener effect
      useEffect(() => {
        if (!tokenContract || !tokenContract.address || !account) {
            console.log("[useEffect Transfer V9] Skipping setup.");
            return;
        };

        console.log(`[useEffect Transfer V9] Setting up listener for ${account} on ${tokenContract.address}`);
        const handler = (from, to, amount) => {
           const a = account.toLowerCase();
           let formattedAmount = 'unknown';
           try {
               formattedAmount = ethers.utils.formatUnits(amount, tokenDecimalsRef.current);
           } catch { /* ignore */ }
           console.log(`[Event V9] Transfer: ${from} -> ${to} (${formattedAmount})`);
           if (from?.toLowerCase() === a || to?.toLowerCase() === a) {
             console.log("[Event V9] Transfer involves current account, refreshing balance.");
             refreshBalance(); // Call without arguments
           }
        };

        let listenerAttached = false;
        try {
          tokenContract.on("Transfer", handler);
          listenerAttached = true;
          console.log("[useEffect Transfer V9] Listener attached.");
        } catch(e) {
          console.error("[useEffect Transfer V9] Error attaching listener:", e);
        }

        return () => {
          if (listenerAttached && tokenContract && typeof tokenContract.off === 'function') { // Check if off exists
              try {
                tokenContract.off("Transfer", handler);
                console.log("[Cleanup V9] Transfer listener detached.");
              } catch(e) {
                console.error("[Cleanup V9] Error detaching Transfer listener:", e);
              }
          } else {
               console.log("[Cleanup V9] Skipping transfer listener detachment (contract or off method missing).");
          }
        };
      }, [tokenContract, account, refreshBalance]); // Keep dependencies


    return {
        account, balance, status, connectWallet, verifyIdentity, mintTokens, transferTokens, burnTokens, refreshBalance,
    };
}

