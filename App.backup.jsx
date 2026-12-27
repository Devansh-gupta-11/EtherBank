import { useState, useEffect } from "react";
import { ethers } from "ethers";
import {
  LayoutDashboard, Wallet, Send, Download,
  QrCode, History, PiggyBank, ChartNoAxesCombined,
  Users, Settings, Landmark, Copy, RefreshCw,
  ExternalLink, Search, ShieldCheck, Sun, Moon
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { QRCodeSVG } from "qrcode.react";

const menus = [
  ["Dashboard", LayoutDashboard],
  ["Send Money", Send],
  ["Receive Money", Download],
  ["QR Payment", QrCode],
  ["Transactions", History],
  ["Savings Vault", PiggyBank],
  ["Analytics", ChartNoAxesCombined],
  ["Beneficiaries", Users],
  ["Settings", Settings],
];

const card = "bg-[#151d32] border border-slate-700/50 rounded-2xl p-6";
const field = "w-full bg-[#0b1020] border border-slate-700 rounded-xl p-3 mt-2 outline-none focus:border-violet-500";
const btn = "bg-violet-600 hover:bg-violet-500 px-5 py-3 rounded-xl font-semibold transition";

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState("0.0000");
  const [chainId, setChainId] = useState("");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [dark, setDark] = useState(true);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [newName, setNewName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [busy, setBusy] = useState(false);

  async function refreshWallet() {
    if (!window.ethereum) return;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_accounts", []);
    if (!accounts.length) {
      setAccount("");
      setBalance("0.0000");
      return;
    }
    const address = accounts[0];
    const bal = await provider.getBalance(address);
    const network = await provider.getNetwork();
    setAccount(address);
    setBalance(Number(ethers.formatEther(bal)).toFixed(4));
    setChainId(network.chainId.toString());
  }

  useEffect(() => {
    refreshWallet().catch(console.error);
    if (!window.ethereum) return;
    const update = () => refreshWallet().catch(console.error);
    window.ethereum.on("accountsChanged", update);
    window.ethereum.on("chainChanged", update);
    return () => {
      window.ethereum.removeListener?.("accountsChanged", update);
      window.ethereum.removeListener?.("chainChanged", update);
    };
  }, []);

  useEffect(() => {
    if (!account || !chainId) {
      setTransactions([]);
      setBeneficiaries([]);
      return;
    }
    const key = `${chainId}:${account.toLowerCase()}`;
    try {
      setTransactions(JSON.parse(localStorage.getItem("tx:" + key) || "[]"));
      setBeneficiaries(JSON.parse(localStorage.getItem("beneficiaries:" + key) || "[]"));
    } catch {
      setTransactions([]);
      setBeneficiaries([]);
    }
  }, [account, chainId]);

  function saveTransactions(items) {
    setTransactions(items);
    localStorage.setItem(
      "tx:" + chainId + ":" + account.toLowerCase(),
      JSON.stringify(items)
    );
  }

  function saveBeneficiaries(items) {
    setBeneficiaries(items);
    localStorage.setItem(
      "beneficiaries:" + chainId + ":" + account.toLowerCase(),
      JSON.stringify(items)
    );
  }

  async function connectWallet() {
    if (!window.ethereum) {
      toast.error("Install MetaMask first");
      return;
    }
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      await refreshWallet();
      toast.success("Wallet connected");
    } catch (e) {
      toast.error(e.shortMessage || e.message);
    }
  }

  async function sendMoney() {
    if (busy) return;
    if (!account) return toast.error("Connect MetaMask first");
    if (!ethers.isAddress(recipient)) return toast.error("Invalid Ethereum address");
    if (!amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0)
      return toast.error("Invalid amount");

    setBusy(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      if ((await signer.getAddress()).toLowerCase() !== account.toLowerCase())
        throw new Error("Wallet account changed. Reconnect first.");

      const tx = await signer.sendTransaction({
        to: recipient,
        value: ethers.parseEther(amount)
      });

      const item = {
        hash: tx.hash,
        to: recipient,
        amount,
        type: "Sent",
        status: "Pending",
        date: new Date().toLocaleString()
      };

      const key = "tx:" + chainId + ":" + account.toLowerCase();
      const existing = JSON.parse(localStorage.getItem(key) || "[]");
      saveTransactions([item, ...existing]);
      toast.success("Transaction submitted");

      const receipt = await tx.wait();
      const updated = JSON.parse(localStorage.getItem(key) || "[]").map(t =>
        t.hash === tx.hash
          ? { ...t, status: receipt.status === 1 ? "Confirmed" : "Failed" }
          : t
      );
      saveTransactions(updated);
      toast.success("Transaction processed");
      setAmount("");
      await refreshWallet();
    } catch (e) {
      toast.error(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  function addBeneficiary() {
    if (!account) return toast.error("Connect wallet first");
    if (!newName.trim() || !ethers.isAddress(newAddress))
      return toast.error("Enter valid name and address");
    if (beneficiaries.some(b => b.address.toLowerCase() === newAddress.toLowerCase()))
      return toast.error("Address already saved");

    saveBeneficiaries([...beneficiaries, {
      name: newName.trim(),
      address: newAddress
    }]);
    setNewName("");
    setNewAddress("");
    toast.success("Beneficiary saved");
  }

  const filtered = transactions.filter(t =>
    (t.hash + t.to + t.status).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={dark ? "dark" : ""}>
      <div className="flex min-h-screen bg-[#0b1020] text-white">
        <Toaster position="top-right" />

        <aside className="w-64 shrink-0 bg-[#101729] border-r border-slate-800 p-5 hidden md:block">
          <div className="flex items-center gap-3 mb-10">
            <Landmark className="text-violet-400" size={32}/>
            <h1 className="text-2xl font-bold">EtherBank</h1>
          </div>
          <p className="text-xs text-slate-500 mb-4">MAIN MENU</p>
          {menus.map(([name, Icon]) => (
            <button key={name} onClick={() => setPage(name)}
              className={`flex items-center gap-3 w-full p-3 rounded-xl mb-2 text-left ${
                page === name ? "bg-violet-600" : "text-slate-400 hover:bg-slate-800"
              }`}>
              <Icon size={19}/>{name}
            </button>
          ))}
          <div className="mt-10 text-xs text-slate-500">
            <ShieldCheck size={18} className="inline mr-2"/>
            Ethereum Web3 Banking
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-5 md:p-9">
          <header className="flex flex-wrap justify-between items-center gap-4 mb-9">
            <div>
              <h2 className="text-3xl font-bold">{page}</h2>
              <p className="text-slate-400 mt-1">
                Your decentralized banking dashboard
              </p>
            </div>
            <div className="flex gap-3">
              <button className="bg-slate-800 p-3 rounded-xl"
                onClick={() => refreshWallet().then(() => toast.success("Refreshed")).catch(e => toast.error(e.message))}>
                <RefreshCw size={18}/>
              </button>
              <button onClick={connectWallet} className={btn}>
                {account ? account.slice(0,6)+"..."+account.slice(-4) : "Connect MetaMask"}
              </button>
            </div>
          </header>

          <div className="flex md:hidden gap-2 overflow-x-auto mb-6 pb-2">
            {menus.map(([name]) => (
              <button key={name} onClick={() => setPage(name)}
                className="shrink-0 bg-slate-800 px-3 py-2 rounded-lg">{name}</button>
            ))}
          </div>

          {page === "Dashboard" && (
            <>
              <div className="grid lg:grid-cols-3 gap-5 mb-7">
                <div className="bg-gradient-to-br from-violet-700 to-indigo-900 rounded-2xl p-7">
                  <Wallet className="mb-6"/>
                  <p className="text-violet-200">Wallet Balance</p>
                  <h3 className="text-4xl font-bold mt-2">{balance} ETH</h3>
                  <p className="text-sm mt-6 opacity-70">
                    Chain ID: {chainId || "Not connected"}
                  </p>
                </div>
                <div className={card}>
                  <p className="text-slate-400">Saved Transactions</p>
                  <h3 className="text-4xl font-bold mt-5">{transactions.length}</h3>
                  <p className="text-sm text-slate-500 mt-5">Local browser records</p>
                </div>
                <div className={card}>
                  <p className="text-slate-400">Wallet Status</p>
                  <h3 className="text-2xl font-bold mt-5">
                    {account ? "Connected" : "Not Connected"}
                  </h3>
                  <p className="text-sm text-slate-500 mt-5">
                    {beneficiaries.length} saved beneficiaries
                  </p>
                </div>
              </div>
              <div className={card}>
                <h3 className="text-xl font-semibold mb-5">Quick Actions</h3>
                <div className="flex flex-wrap gap-3">
                  {["Send Money","Receive Money","QR Payment","Transactions"].map(x => (
                    <button key={x} className={btn} onClick={() => setPage(x)}>{x}</button>
                  ))}
                </div>
              </div>
              <div className={`${card} mt-6`}>
                <h3 className="text-xl font-semibold mb-4">Recent Activity</h3>
                {transactions.length === 0
                  ? <p className="text-slate-400">No saved transactions yet.</p>
                  : transactions.slice(0,5).map(t => (
                    <div key={t.hash} className="py-3 border-b border-slate-700 flex justify-between gap-3">
                      <span>{t.type} {t.amount} ETH</span>
                      <span className="text-violet-400">{t.status}</span>
                    </div>
                  ))}
              </div>
            </>
          )}

          {page === "Send Money" && (
            <div className={`${card} max-w-xl`}>
              <h3 className="text-xl font-bold mb-5">Transfer Ethereum</h3>
              <label>Recipient Address</label>
              <input className={field} value={recipient}
                onChange={e => setRecipient(e.target.value)} placeholder="0x..." />
              <label className="block mt-5">Amount (ETH)</label>
              <input className={field} type="number" min="0" step="any"
                value={amount} onChange={e => setAmount(e.target.value)}
                placeholder="0.01" />
              <p className="text-slate-400 text-sm mt-4">
                Available: {balance} ETH. Network gas fees apply.
              </p>
              <button disabled={busy} className={`${btn} mt-6 w-full disabled:opacity-50`}
                onClick={sendMoney}>
                {busy ? "Processing..." : "Send ETH"}
              </button>
            </div>
          )}

          {(page === "Receive Money" || page === "QR Payment") && (
            <div className={`${card} max-w-lg text-center`}>
              <h3 className="text-xl font-bold mb-5">Receive Ethereum</h3>
              {account ? (
                <>
                  <div className="bg-white p-5 inline-block rounded-xl">
                    <QRCodeSVG value={`ethereum:${account}@${chainId}`} size={200}/>
                  </div>
                  <p className="break-all mt-5 text-sm text-slate-400">{account}</p>
                  <button className={`${btn} mt-5`} onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(account);
                      toast.success("Address copied");
                    } catch { toast.error("Copy failed"); }
                  }}>
                    <Copy size={16} className="inline mr-2"/>Copy Address
                  </button>
                  <p className="text-xs text-slate-500 mt-5">
                    QR contains your Ethereum address and chain ID.
                  </p>
                </>
              ) : <p>Connect MetaMask to display your QR code.</p>}
            </div>
          )}

          {page === "Transactions" && (
            <div className={card}>
              <h3 className="text-xl font-bold mb-5">Transaction History</h3>
              <div className="flex items-center gap-2 bg-[#0b1020] rounded-xl p-3 mb-5">
                <Search size={18}/>
                <input className="bg-transparent outline-none w-full"
                  placeholder="Search transaction hash, address or status"
                  value={search} onChange={e => setSearch(e.target.value)}/>
              </div>
              {filtered.length === 0
                ? <p className="text-slate-400">No matching saved transactions.</p>
                : filtered.map(tx => (
                  <div key={tx.hash} className="border-b border-slate-700 py-4">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold">{tx.type}: {tx.amount} ETH</p>
                      <span className="text-violet-400">{tx.status}</span>
                    </div>
                    <p className="text-sm text-slate-400 break-all mt-2">{tx.hash}</p>
                    <p className="text-xs text-slate-500 mt-2">{tx.date}</p>
                  </div>
                ))}
            </div>
          )}

          {page === "Beneficiaries" && (
            <div className={`${card} max-w-2xl`}>
              <h3 className="text-xl font-bold mb-5">Saved Beneficiaries</h3>
              <input className={field} placeholder="Beneficiary name"
                value={newName} onChange={e => setNewName(e.target.value)}/>
              <input className={field} placeholder="Ethereum address 0x..."
                value={newAddress} onChange={e => setNewAddress(e.target.value)}/>
              <button className={`${btn} mt-4`} onClick={addBeneficiary}>
                Add Beneficiary
              </button>
              <div className="mt-6">
                {beneficiaries.map(b => (
                  <div key={b.address} className="border-b border-slate-700 py-4">
                    <p className="font-semibold">{b.name}</p>
                    <p className="text-xs text-slate-400 break-all mt-1">{b.address}</p>
                    <button className="text-violet-400 mt-2" onClick={() => {
                      setRecipient(b.address);
                      setPage("Send Money");
                    }}>Send Money</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {page === "Settings" && (
            <div className={`${card} max-w-xl`}>
              <h3 className="text-xl font-bold mb-5">Settings</h3>
              <p className="text-slate-400 mb-3">Connected Network</p>
              <p className="mb-6">Chain ID: {chainId || "Not connected"}</p>
              <button className={btn} onClick={() => setDark(!dark)}>
                {dark ? <Moon className="inline mr-2"/> : <Sun className="inline mr-2"/>}
                Theme: {dark ? "Dark" : "Light"}
              </button>
            </div>
          )}

          {["Savings Vault","Analytics"].includes(page) && (
            <div className={card}>
              <h3 className="text-xl font-bold">{page}</h3>
              <p className="text-slate-400 mt-3">
                This feature requires the next smart-contract integration stage.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
