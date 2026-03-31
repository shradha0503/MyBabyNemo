import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

const Navbar = () => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("metamask_account");
    if (saved) setAccount(saved);
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) { setAccount(null); localStorage.removeItem("metamask_account"); }
      else { setAccount(accounts[0]); localStorage.setItem("metamask_account", accounts[0]); }
    };
    if ((window as any).ethereum) (window as any).ethereum.on("accountsChanged", handleAccountsChanged);
    return () => { if ((window as any).ethereum) (window as any).ethereum.removeListener("accountsChanged", handleAccountsChanged); };
  }, []);

  const connectMetaMask = async () => {
    if (!(window as any).ethereum) { alert("MetaMask not found."); return; }
    setConnecting(true);
    try {
      const accounts: string[] = await (window as any).ethereum.request({ method: "eth_requestAccounts" });
      if (accounts.length > 0) { setAccount(accounts[0]); localStorage.setItem("metamask_account", accounts[0]); }
    } catch (err) { console.error(err); } finally { setConnecting(false); }
  };

  const shortAddress = (addr: string) => addr.slice(0, 6) + "..." + addr.slice(-4);

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/dashboard", label: "Dashboard" },
    { to: "/swap", label: "Swap" },
    { to: "/nft", label: "NFT" },
    { to: "/#prices", label: "Prices" },
    { to: "/#faq", label: "FAQ" },
  ];

  return (
    <nav style={{ background: "rgba(11,15,25,0.95)", borderBottom: "1px solid rgba(0,212,255,0.15)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50, padding: "0 24px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: "64px" }}>
        <Link to="/" style={{ textDecoration: "none" }}>
          <span style={{ fontSize: "22px", fontWeight: 700, color: "#00D4FF", letterSpacing: "1px" }}>NEMO</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {navLinks.map(({ to, label }) => (
            <Link key={to} to={to} style={{ padding: "6px 12px", borderRadius: "6px", textDecoration: "none", fontSize: "13px", fontWeight: 500, color: location.pathname === to ? "#00D4FF" : "#9CA3AF", background: location.pathname === to ? "rgba(0,212,255,0.1)" : "transparent" }}>
              {label}
            </Link>
          ))}
        </div>
        <button onClick={account ? undefined : connectMetaMask} disabled={connecting} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid", borderColor: account ? "rgba(34,211,238,0.5)" : "#00D4FF", background: account ? "rgba(34,211,238,0.08)" : "rgba(0,212,255,0.12)", color: account ? "#22D3EE" : "#00D4FF", fontSize: "13px", fontWeight: 600, cursor: account ? "default" : "pointer", whiteSpace: "nowrap" }}>
          {connecting ? "Connecting..." : account ? shortAddress(account) : "Connect Wallet"}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;

