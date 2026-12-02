import { createContext, useContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import { HARDHAT_CHAIN_HEX, HARDHAT_CHAIN_ID } from "../services/blockchainService";

export const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [signer, setSigner] = useState(null);
  const [error, setError] = useState("");
  const [isMetaMaskInstalled, setIsMetaMaskInstalled] = useState(false);

  const isCorrectNetwork = chainId === HARDHAT_CHAIN_ID;

  const syncWallet = async () => {
    if (!window.ethereum) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.listAccounts();
      const network = await provider.getNetwork();
      setChainId(Number(network.chainId));

      if (accounts.length > 0) {
        const activeSigner = await provider.getSigner();
        setSigner(activeSigner);
        setAccount(await activeSigner.getAddress());
      } else {
        setSigner(null);
        setAccount("");
      }
    } catch (err) {
      console.error("Wallet sync error:", err);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && window.ethereum) {
      setIsMetaMaskInstalled(true);
      syncWallet();

      const handleAccounts = (accounts) => {
        if (!accounts || accounts.length === 0) {
          setSigner(null);
          setAccount("");
        } else {
          syncWallet();
        }
      };

      const handleChain = () => {
        syncWallet();
      };

      window.ethereum.on("accountsChanged", handleAccounts);
      window.ethereum.on("chainChanged", handleChain);
      return () => {
        window.ethereum.removeListener("accountsChanged", handleAccounts);
        window.ethereum.removeListener("chainChanged", handleChain);
      };
    }
  }, []);

  const connectWallet = async () => {
    setError("");
    if (!window.ethereum) {
      setError("MetaMask is not installed. Please install the MetaMask browser extension.");
      return null;
    }
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      await syncWallet();
      const provider = new ethers.BrowserProvider(window.ethereum);
      const activeSigner = await provider.getSigner();
      const addr = await activeSigner.getAddress();
      setSigner(activeSigner);
      setAccount(addr);
      return addr;
    } catch (err) {
      setError(err.message || "Wallet connection rejected");
      return null;
    }
  };

  const switchToHardhatNetwork = async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: HARDHAT_CHAIN_HEX }]
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: HARDHAT_CHAIN_HEX,
              chainName: "Hardhat Localhost 8545",
              rpcUrls: ["http://127.0.0.1:8545"],
              nativeCurrency: { name: "Hardhat ETH", symbol: "ETH", decimals: 18 }
            }
          ]
        });
      } else {
        setError(switchError.message);
      }
    }
  };

  const disconnectWallet = async () => {
    setError("");
    try {
      if (window.ethereum) {
        await window.ethereum.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }]
        });
      }
    } catch (_) {
      // Fallback if extension version does not support wallet_revokePermissions
    } finally {
      setSigner(null);
      setAccount("");
    }
  };

  return (
    <WalletContext.Provider
      value={{
        account,
        chainId,
        signer,
        error,
        isMetaMaskInstalled,
        isCorrectNetwork,
        connectWallet,
        disconnectWallet,
        switchToHardhatNetwork
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);