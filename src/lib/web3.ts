import { ethers } from "ethers";

export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7";
export const DEFAULT_AGREEMENT_CONTRACT =
  "0x4F9909EE6e921cd45723735f48DE82A804F46Df6";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function getEthereumProvider(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as { ethereum?: EthereumProvider };
  return win.ethereum ?? null;
}

export function isMetaMaskInstalled(): boolean {
  return Boolean(getEthereumProvider());
}

export function formatShortAddress(address?: string | null): string {
  if (!address || address.length < 10) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export async function ensureSepoliaNetwork(): Promise<void> {
  const ethereum = getEthereumProvider();
  if (!ethereum) {
    throw new Error("MetaMask is not installed. Please install MetaMask to continue.");
  }

  const currentChainHex = (await ethereum.request({
    method: "eth_chainId",
  })) as string;

  if (currentChainHex?.toLowerCase() === SEPOLIA_CHAIN_ID_HEX) {
    return;
  }

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: SEPOLIA_CHAIN_ID_HEX,
            chainName: "Ethereum Sepolia Testnet",
            nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
          },
        ],
      });
    } else {
      throw new Error("Please switch your MetaMask network to Ethereum Sepolia Testnet.");
    }
  }
}

export async function connectMetaMaskWallet(): Promise<{
  address: string;
  chainId: number;
}> {
  const ethereum = getEthereumProvider();
  if (!ethereum) {
    throw new Error(
      "MetaMask browser extension was not detected. Please install MetaMask and try again."
    );
  }

  // Request fresh eth_accounts permissions so MetaMask always opens the
  // account selector instead of silently returning the first cached account.
  try {
    await ethereum.request({
      method: "wallet_requestPermissions",
      params: [{ eth_accounts: {} }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4001) {
      throw new Error("MetaMask account selection was cancelled.");
    }
    // Fall back to eth_requestAccounts only if wallet_requestPermissions is unsupported
    if (code !== -32601) {
      throw err;
    }
  }

  let accounts = (await ethereum.request({
    method: "eth_accounts",
  })) as string[];

  if (!accounts || accounts.length === 0) {
    accounts = (await ethereum.request({
      method: "eth_requestAccounts",
    })) as string[];
  }

  if (!accounts || accounts.length === 0) {
    throw new Error("No MetaMask account was selected.");
  }

  await ensureSepoliaNetwork();

  return {
    address: ethers.getAddress(accounts[0]),
    chainId: SEPOLIA_CHAIN_ID,
  };
}

export async function signAgreementWithMetaMask(params: {
  agreementId: string;
  agreementHash: string;
  chainId?: number;
  contractAddress?: string;
}): Promise<{ signature: string; signerAddress: string }> {
  const ethereum = getEthereumProvider();
  if (!ethereum) {
    throw new Error("MetaMask is required to sign this agreement on-chain.");
  }

  await ensureSepoliaNetwork();

  const provider = new ethers.BrowserProvider(ethereum);
  const signer = await provider.getSigner();
  const signerAddress = await signer.getAddress();

  const hexAgreementId = params.agreementId.startsWith("0x")
    ? params.agreementId
    : ethers.keccak256(ethers.toUtf8Bytes(params.agreementId));

  const digest = ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "bytes32", "string"],
      [
        params.chainId ?? SEPOLIA_CHAIN_ID,
        params.contractAddress ?? DEFAULT_AGREEMENT_CONTRACT,
        hexAgreementId,
        params.agreementHash,
        "SIGN_AGREEMENT",
      ]
    )
  );

  const signature = await signer.signMessage(ethers.getBytes(digest));
  return { signature, signerAddress };
}
