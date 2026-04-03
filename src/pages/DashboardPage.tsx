import { useState, useEffect } from "react";
import { tokenAPI } from "@/services/api";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

const DashboardPage = () => {
  const [activeTab, setActiveTab] = useState<"dashboard" | "account">("dashboard");
  const [tokens, setTokens] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalBalance, setTotalBalance] = useState(0);

  // Buy/Sell modal state
  const [tradeModal, setTradeModal] = useState<{ type: "buy" | "sell"; token: any } | null>(null);
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeMsg, setTradeMsg] = useState("");

  // Security modal state
  const [secModal, setSecModal] = useState(false);
  const [secStep, setSecStep] = useState<"menu" | "otp-send" | "otp-verify" | "set-pin">("menu");
  const [secMobile, setSecMobile] = useState("");
  const [secOtp, setSecOtp] = useState("");
  const [secPin, setSecPin] = useState("");
  const [secConfirm, setSecConfirm] = useState("");
  const [secLoading, setSecLoading] = useState(false);
  const [secError, setSecError] = useState("");
  const [secSuccess, setSecSuccess] = useState("");

  const secReset = () => { setSecStep("menu"); setSecOtp(""); setSecPin(""); setSecConfirm(""); setSecError(""); setSecSuccess(""); };

  const secSendOtp = async () => {
    if (!secMobile) return setSecError("Mobile number required");
    // Mobile number validation
    const mobileRegex = /^\+?[0-9]{7,15}$/;
    if (!mobileRegex.test(secMobile.replace(/\s/g, ""))) {
      return setSecError("Invalid mobile number. Use format: +91XXXXXXXXXX");
    }
    setSecLoading(true); setSecError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: secMobile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      if (data.dev_otp) {
        setSecOtp(data.dev_otp);
        setSecSuccess(`Dev mode: OTP is ${data.dev_otp}`);
      }
      setSecStep("otp-verify");
    } catch (e: any) { setSecError(e.message); }
    finally { setSecLoading(false); }
  };

  const secVerifyOtp = async () => {
    if (!secOtp) return setSecError("Enter OTP");
    setSecLoading(true); setSecError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: secMobile, otp_code: secOtp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid OTP");
      setSecStep("set-pin");
    } catch (e: any) { setSecError(e.message); }
    finally { setSecLoading(false); }
  };

  const secSetPin = async () => {
    if (secPin.length !== 4) return setSecError("PIN must be 4 digits");
    if (secPin !== secConfirm) return setSecError("PINs do not match");
    setSecLoading(true); setSecError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/set-pin`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: secMobile, pin: secPin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setSecSuccess("PIN updated successfully!");
      setTimeout(() => { setSecModal(false); secReset(); }, 1500);
    } catch (e: any) { setSecError(e.message); }
    finally { setSecLoading(false); }
  };

  const [isEditing, setIsEditing] = useState(false);
  const [userData, setUserData] = useState({
    name: "",
    email: "",
    walletAddress: "",
  });
  const [userLoading, setUserLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem("auth_token");
      if (!token) { setUserLoading(false); return; }
      try {
        const res = await fetch(`${API_BASE}/api/auth/verify`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const u = data.user;
          setUserData({
            name: u.name && u.name.trim() !== "" ? u.name : "User",
            email: u.email || "",
            walletAddress: u.walletAddress || "",
          });
        } else {
          // token invalid — clear and redirect to login
          localStorage.removeItem("auth_token");
          window.location.href = "/login";
        }
      } catch (e) {
        console.error("Failed to fetch user", e);
      } finally {
        setUserLoading(false);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      let tokensData: any = { tokens: [] };
      try {
        tokensData = await tokenAPI.getAll();
      } catch (e) {
        console.warn("Could not fetch tokens from backend:", e);
      }
      const tokenList = tokensData?.tokens || tokensData?.data || [];
      setTokens(tokenList);
      const total = 0;
      setTotalBalance(total);
      setTransactions([]);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const tabStyle = (tab: string) => ({
    padding: "10px 28px",
    borderRadius: "10px",
    fontWeight: "600" as const,
    cursor: "pointer" as const,
    border: activeTab === tab ? "1px solid #00D4FF" : "1px solid transparent",
    transition: "all 0.2s",
    backgroundColor: activeTab === tab ? "rgba(0,212,255,0.15)" : "transparent",
    color: activeTab === tab ? "#00D4FF" : "#6B7280",
    boxShadow: activeTab === tab ? "0 0 10px rgba(0,212,255,0.3)" : "none",
  });

  return (
    <>
    <main
      style={{
        minHeight: "100vh",
        paddingTop: "80px",
        paddingBottom: "48px",
        background: "linear-gradient(135deg, #0B0F19 0%, #111827 100%)",
        color: "white",
      }}
    >
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 20px" }}>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "32px",
            backgroundColor: "rgba(255,255,255,0.03)",
            padding: "6px",
            borderRadius: "14px",
            width: "fit-content",
            border: "1px solid rgba(0,212,255,0.15)",
          }}
        >
          <button style={tabStyle("dashboard")} onClick={() => setActiveTab("dashboard")}>Dashboard</button>
          <button style={tabStyle("account")} onClick={() => setActiveTab("account")}>Account</button>
        </div>

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <>
            <div style={{ marginBottom: "32px" }}>
              <h1 style={{ fontSize: "32px", fontWeight: "bold", color: "#FFFFFF" }}>Dashboard</h1>
              <p style={{ color: "#6B7280" }}>Welcome back! Here's your portfolio overview</p>
            </div>

            {loading ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "200px" }}>
                <p style={{ color: "#00D4FF", fontSize: "20px" }}>Loading...</p>
              </div>
            ) : (
              <>
                {/* Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px", marginBottom: "32px" }}>
                  <div
                    style={{
                      background: "linear-gradient(135deg, rgba(0,212,255,0.2) 0%, rgba(34,211,238,0.1) 100%)",
                      padding: "28px",
                      borderRadius: "20px",
                      border: "1px solid rgba(0,212,255,0.4)",
                      boxShadow: "0 0 20px rgba(0,212,255,0.15)",
                    }}
                  >
                    <div style={{ fontSize: "13px", color: "#C9D1D9", marginBottom: "6px" }}>Total Balance</div>
                    <div style={{ fontSize: "28px", fontWeight: "bold", color: "#00D4FF" }}>
                      ${totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: "13px", color: "#4ade80", marginTop: "4px" }}>↑ 12.5% from last month</div>
                  </div>
                  {[
                    { label: "Portfolio Value", value: `$${(totalBalance * 0.85).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, sub: "↓ 2.3% today", subColor: "#f87171" },
                    { label: "Transactions", value: transactions.length.toString(), sub: "Last 30 days", subColor: "#6B7280" },
                    { label: "Active Wallets", value: "3", sub: "Ethereum, Solana, BNB", subColor: "#6B7280" },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      style={{
                        backgroundColor: "rgba(17,24,39,0.8)",
                        padding: "28px",
                        borderRadius: "20px",
                        border: "1px solid rgba(0,212,255,0.15)",
                      }}
                    >
                      <div style={{ fontSize: "13px", color: "#6B7280", marginBottom: "6px" }}>{stat.label}</div>
                      <div style={{ fontSize: "28px", fontWeight: "bold", color: "#FFFFFF" }}>{stat.value}</div>
                      <div style={{ fontSize: "13px", color: stat.subColor, marginTop: "4px" }}>{stat.sub}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                  {/* Assets */}
                  <div
                    style={{
                      backgroundColor: "rgba(17,24,39,0.8)",
                      padding: "28px",
                      borderRadius: "20px",
                      border: "1px solid rgba(0,212,255,0.15)",
                    }}
                  >
                    <h2 style={{ fontSize: "20px", fontWeight: "bold", marginBottom: "16px", color: "#FFFFFF" }}>Your Assets</h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      {tokens.slice(0, 5).map((token) => {
                        const holdings = 0;
                        const value = 0;
                        const change = "0.00";
                        return (
                          <div
                            key={token.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "12px",
                              backgroundColor: "rgba(0,212,255,0.03)",
                              borderRadius: "10px",
                              border: "1px solid rgba(0,212,255,0.1)",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                              <div
                                style={{
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "50%",
                                  backgroundColor: "#00D4FF",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "bold",
                                  fontSize: "12px",
                                  color: "#0B0F19",
                                }}
                              >
                                {token.symbol.substring(0, 2)}
                              </div>
                              <div>
                                <div style={{ fontWeight: "600", color: "#FFFFFF" }}>{token.symbol}</div>
                                <div style={{ fontSize: "12px", color: "#6B7280" }}>{token.name}</div>
                              </div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontWeight: "600", color: "#FFFFFF" }}>{holdings.toFixed(4)}</div>
                              <div style={{ fontSize: "12px", color: "#6B7280" }}>${value.toFixed(2)}</div>
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: parseFloat(change) >= 0 ? "#4ade80" : "#f87171" }}>
                              {parseFloat(change) >= 0 ? "+" : ""}{change}%
                            </div>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                onClick={() => { setTradeAmount(""); setTradeMsg(""); setTradeModal({ type: "buy", token }); }}
                                style={{ padding: "5px 12px", backgroundColor: "rgba(74,222,128,0.15)", color: "#4ade80", border: "1px solid rgba(74,222,128,0.4)", borderRadius: "8px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
                              >Buy</button>
                              <button
                                onClick={() => { setTradeAmount(""); setTradeMsg(""); setTradeModal({ type: "sell", token }); }}
                                style={{ padding: "5px 12px", backgroundColor: "rgba(248,113,113,0.15)", color: "#f87171", border: "1px solid rgba(248,113,113,0.4)", borderRadius: "8px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
                              >Sell</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Transactions */}
                  <div
                    style={{
                      backgroundColor: "rgba(17,24,39,0.8)",
                      padding: "28px",
                      borderRadius: "20px",
                      border: "1px solid rgba(0,212,255,0.15)",
                    }}
                  >
                    <h2 style={{ fontSize: "20px", fontWeight: "bold", marginBottom: "16px", color: "#FFFFFF" }}>Recent Activity</h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      {transactions.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "32px", color: "#6B7280", fontSize: "14px" }}>
                          No transactions yet
                        </div>
                      ) : transactions.map((tx) => (
                        <div
                          key={tx.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "12px",
                            backgroundColor: "rgba(0,212,255,0.03)",
                            borderRadius: "10px",
                            border: "1px solid rgba(0,212,255,0.1)",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <div
                              style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "50%",
                                backgroundColor:
                                  tx.type === "receive"
                                    ? "rgba(74,222,128,0.2)"
                                    : tx.type === "send"
                                    ? "rgba(248,113,113,0.2)"
                                    : "rgba(0,212,255,0.2)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "16px",
                              }}
                            >
                              {tx.type === "receive" ? "↓" : tx.type === "send" ? "↑" : "⇄"}
                            </div>
                            <div>
                              <div style={{ fontWeight: "600", textTransform: "capitalize", color: "#FFFFFF" }}>{tx.type}</div>
                              <div style={{ fontSize: "12px", color: "#6B7280" }}>{tx.date}</div>
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontWeight: "600", color: tx.type === "receive" ? "#4ade80" : "#FFFFFF" }}>
                              {tx.type === "receive" ? "+" : "-"}{tx.amount} {tx.token}
                            </div>
                            <div style={{ fontSize: "12px", color: "#00D4FF" }}>{tx.status}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {/* ACCOUNT TAB */}
        {activeTab === "account" && (
          <div style={{ opacity: 1 }}>
            <h1 style={{ fontSize: "32px", fontWeight: "bold", marginBottom: "8px", color: "#FFFFFF" }}>My Account</h1>
            <p style={{ color: "#6B7280", marginBottom: "32px" }}>Manage your profile and settings</p>

            {userLoading ? (
              <p style={{ color: "#00D4FF" }}>Loading user data...</p>
            ) : (
            <div style={{ maxWidth: "700px" }}>
              {/* Profile Card */}
              <div
                style={{
                  backgroundColor: "rgba(17,24,39,0.8)",
                  borderRadius: "20px",
                  padding: "32px",
                  border: "1px solid rgba(0,212,255,0.2)",
                  marginBottom: "20px",
                  boxShadow: "0 0 20px rgba(0,212,255,0.05)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "28px" }}>
                  <div
                    style={{
                      width: "80px",
                      height: "80px",
                      borderRadius: "50%",
                      backgroundColor: "rgba(0,212,255,0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "32px",
                      fontWeight: "bold",
                      color: "#00D4FF",
                      border: "2px solid #00D4FF",
                      boxShadow: "0 0 15px rgba(0,212,255,0.3)",
                    }}
                  >
                    {userData.name.charAt(0)}
                  </div>
                  <div>
                    <h2 style={{ fontSize: "22px", fontWeight: "bold", color: "#FFFFFF" }}>{userData.name}</h2>
                    <p style={{ color: "#6B7280" }}>{userData.email}</p>
                  </div>
                  <button
                    onClick={async () => {
                      if (isEditing) {
                        const token = localStorage.getItem("auth_token");
                        if (token) {
                          try {
                            await fetch(`${API_BASE}/api/users/profile`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ name: userData.name, email: userData.email }),
                            });
                          } catch (e) { console.error(e); }
                        }
                      }
                      setIsEditing(!isEditing);
                    }}
                    style={{
                      marginLeft: "auto",
                      padding: "8px 20px",
                      backgroundColor: "rgba(0,212,255,0.15)",
                      color: "#00D4FF",
                      border: "1px solid #00D4FF",
                      borderRadius: "10px",
                      cursor: "pointer",
                      fontWeight: "600",
                    }}
                  >
                    {isEditing ? "Save" : "Edit"}
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {[
                    { label: "Full Name", icon: "", field: "name", type: "text" },
                    { label: "Email", icon: "", field: "email", type: "email" },
                  ].map(({ label, icon, field, type }) => (
                    <div
                      key={field}
                      style={{
                        backgroundColor: "rgba(0,212,255,0.03)",
                        padding: "16px",
                        borderRadius: "12px",
                        border: "1px solid rgba(0,212,255,0.1)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", color: "#6B7280", fontSize: "13px" }}>
                        <span>{icon}</span><span>{label}</span>
                      </div>
                      {isEditing ? (
                        <input
                          type={type}
                          value={userData[field as keyof typeof userData]}
                          onChange={(e) => setUserData({ ...userData, [field]: e.target.value })}
                          style={{
                            width: "100%",
                            backgroundColor: "rgba(255,255,255,0.05)",
                            border: "1px solid rgba(0,212,255,0.3)",
                            borderRadius: "8px",
                            padding: "8px 12px",
                            color: "white",
                            fontSize: "15px",
                          }}
                        />
                      ) : (
                        <p style={{ fontWeight: "500", color: "#FFFFFF" }}>{userData[field as keyof typeof userData]}</p>
                      )}
                    </div>
                  ))}

                  <div
                    style={{
                      backgroundColor: "rgba(0,212,255,0.03)",
                      padding: "16px",
                      borderRadius: "12px",
                      border: "1px solid rgba(0,212,255,0.1)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", color: "#6B7280", fontSize: "13px" }}>
                      <span>Wallet Address</span>
                    </div>
                    <p style={{ fontFamily: "monospace", fontSize: "13px", wordBreak: "break-all", color: "#00D4FF" }}>
                      {userData.walletAddress}
                    </p>
                  </div>
                </div>
              </div>

              {/* Settings */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
                {[
                  { icon: "", title: "Security", desc: "PIN & 2FA" },
                  { icon: "", title: "Notifications", desc: "Alert preferences" },
                ].map((item) => (
                  <div
                    key={item.title}
                    style={{
                      backgroundColor: "rgba(17,24,39,0.8)",
                      padding: "20px",
                      borderRadius: "16px",
                      border: "1px solid rgba(0,212,255,0.15)",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      if (item.title === "Security") { secReset(); setSecModal(true); }
                      else alert(`${item.title} settings coming soon!`);
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.4)")}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.15)")}
                  >
                    <div style={{ fontSize: "28px", marginBottom: "8px" }}>{item.icon}</div>
                    <div style={{ fontWeight: "600", marginBottom: "4px", color: "#FFFFFF" }}>{item.title}</div>
                    <div style={{ fontSize: "13px", color: "#6B7280" }}>{item.desc}</div>
                  </div>
                ))}
              </div>

              {/* Logout */}
              <button
                onClick={() => {
                  if (confirm("Logout?")) {
                    localStorage.removeItem("auth_token");
                    window.location.href = "/login";
                  }
                }}
                style={{
                  width: "100%",
                  padding: "14px",
                  backgroundColor: "rgba(220,53,69,0.15)",
                  color: "#f87171",
                  border: "1px solid rgba(248,113,113,0.4)",
                  borderRadius: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "16px",
                }}
              >
                Logout
              </button>
            </div>
            )}
          </div>
        )}
      </div>

      {/* Security Modal */}
      {secModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
          <div style={{ backgroundColor: "#111827", border: "1px solid rgba(0,212,255,0.3)", borderRadius: "20px", padding: "32px", width: "100%", maxWidth: "400px", boxShadow: "0 0 40px rgba(0,212,255,0.15)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Security</h2>
              <button onClick={() => { setSecModal(false); secReset(); }} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "20px" }}>✕</button>
            </div>

            {secError && <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.4)", borderRadius: "8px", padding: "10px 14px", color: "#f87171", fontSize: "13px", marginBottom: "16px" }}>{secError}</div>}
            {secSuccess && <div style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.4)", borderRadius: "8px", padding: "10px 14px", color: "#4ade80", fontSize: "13px", marginBottom: "16px" }}>{secSuccess}</div>}

            {secStep === "menu" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <p style={{ color: "#6B7280", fontSize: "14px", marginBottom: "8px" }}>Manage your account security</p>
                <button
                  onClick={() => setSecStep("otp-send")}
                  style={{ padding: "14px", backgroundColor: "rgba(0,212,255,0.15)", color: "#00D4FF", border: "1px solid rgba(0,212,255,0.4)", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "15px" }}
                >
                  🔑 Change / Set PIN
                </button>
              </div>
            )}

            {secStep === "otp-send" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <button onClick={() => setSecStep("menu")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
                <p style={{ color: "#C9D1D9", fontSize: "14px", margin: 0 }}>Enter your mobile number to receive OTP</p>
                <input
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "1px solid rgba(0,212,255,0.3)", backgroundColor: "rgba(255,255,255,0.05)", color: "#FFFFFF", fontSize: "15px", outline: "none", boxSizing: "border-box" }}
                  type="tel" placeholder="Enter your valid mobile number" value={secMobile}
                  onChange={e => setSecMobile(e.target.value)}
                />
                <button onClick={secSendOtp} disabled={secLoading}
                  style={{ padding: "13px", backgroundColor: "#00D4FF", color: "#0B0F19", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "15px" }}>
                  {secLoading ? "Sending..." : "Send OTP"}
                </button>
              </div>
            )}

            {secStep === "otp-verify" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <button onClick={() => setSecStep("otp-send")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
                <p style={{ color: "#C9D1D9", fontSize: "14px", margin: 0 }}>Enter OTP sent to <span style={{ color: "#00D4FF" }}>{secMobile}</span></p>
                <input
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "1px solid rgba(0,212,255,0.3)", backgroundColor: "rgba(255,255,255,0.05)", color: "#FFFFFF", fontSize: "22px", letterSpacing: "8px", textAlign: "center", outline: "none", boxSizing: "border-box" }}
                  type="text" maxLength={6} placeholder="------" value={secOtp}
                  onChange={e => setSecOtp(e.target.value.replace(/\D/g, ""))}
                />
                <button onClick={secVerifyOtp} disabled={secLoading}
                  style={{ padding: "13px", backgroundColor: "#00D4FF", color: "#0B0F19", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "15px" }}>
                  {secLoading ? "Verifying..." : "Verify OTP"}
                </button>
              </div>
            )}

            {secStep === "set-pin" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <p style={{ color: "#C9D1D9", fontSize: "14px", margin: 0 }}>Set your new 4-digit PIN</p>
                <input
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "1px solid rgba(0,212,255,0.3)", backgroundColor: "rgba(255,255,255,0.05)", color: "#FFFFFF", fontSize: "22px", letterSpacing: "8px", textAlign: "center", outline: "none", boxSizing: "border-box" }}
                  type="password" maxLength={4} placeholder="••••" value={secPin}
                  onChange={e => setSecPin(e.target.value.replace(/\D/g, ""))}
                />
                <input
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "1px solid rgba(0,212,255,0.3)", backgroundColor: "rgba(255,255,255,0.05)", color: "#FFFFFF", fontSize: "22px", letterSpacing: "8px", textAlign: "center", outline: "none", boxSizing: "border-box" }}
                  type="password" maxLength={4} placeholder="Confirm ••••" value={secConfirm}
                  onChange={e => setSecConfirm(e.target.value.replace(/\D/g, ""))}
                />
                <button onClick={secSetPin} disabled={secLoading}
                  style={{ padding: "13px", backgroundColor: "#00D4FF", color: "#0B0F19", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "15px" }}>
                  {secLoading ? "Saving..." : "Save PIN"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>

    {/* Buy/Sell Modal */}
    {tradeModal && (
      <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
        <div style={{ backgroundColor: "#111827", border: `1px solid ${tradeModal.type === "buy" ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)"}`, borderRadius: "20px", padding: "32px", width: "100%", maxWidth: "380px", boxShadow: "0 0 40px rgba(0,0,0,0.5)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>
              {tradeModal.type === "buy" ? "🟢 Buy" : "🔴 Sell"} {tradeModal.token.symbol}
            </h2>
            <button onClick={() => setTradeModal(null)} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "20px" }}>✕</button>
          </div>

          <div style={{ backgroundColor: "rgba(255,255,255,0.04)", borderRadius: "12px", padding: "14px", marginBottom: "20px" }}>
            <div style={{ color: "#6B7280", fontSize: "12px", marginBottom: "4px" }}>Current Price</div>
            <div style={{ color: "#00D4FF", fontSize: "22px", fontWeight: "700" }}>${parseFloat(tradeModal.token.price_usd).toLocaleString()}</div>
            <div style={{ color: "#6B7280", fontSize: "12px" }}>{tradeModal.token.name}</div>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={{ color: "#C9D1D9", fontSize: "13px", display: "block", marginBottom: "6px" }}>
              Amount (USD)
            </label>
            <input
              type="number"
              placeholder="Enter amount in USD"
              value={tradeAmount}
              onChange={e => { setTradeAmount(e.target.value); setTradeMsg(""); }}
              style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "1px solid rgba(0,212,255,0.3)", backgroundColor: "rgba(255,255,255,0.05)", color: "#FFFFFF", fontSize: "15px", outline: "none", boxSizing: "border-box" }}
            />
            {tradeAmount && parseFloat(tradeAmount) > 0 && (
              <div style={{ color: "#6B7280", fontSize: "12px", marginTop: "6px" }}>
                ≈ {(parseFloat(tradeAmount) / parseFloat(tradeModal.token.price_usd)).toFixed(6)} {tradeModal.token.symbol}
              </div>
            )}
          </div>

          {tradeMsg && (
            <div style={{ backgroundColor: tradeMsg.includes("✅") ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", border: `1px solid ${tradeMsg.includes("✅") ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)"}`, borderRadius: "8px", padding: "10px 14px", color: tradeMsg.includes("✅") ? "#4ade80" : "#f87171", fontSize: "13px", marginBottom: "16px" }}>
              {tradeMsg}
            </div>
          )}

          <button
            onClick={() => {
              if (!tradeAmount || parseFloat(tradeAmount) <= 0) { setTradeMsg("Please enter a valid amount"); return; }
              setTradeMsg(`✅ ${tradeModal.type === "buy" ? "Bought" : "Sold"} $${tradeAmount} worth of ${tradeModal.token.symbol} successfully!`);
              setTimeout(() => setTradeModal(null), 1500);
            }}
            style={{ width: "100%", padding: "13px", backgroundColor: tradeModal.type === "buy" ? "#4ade80" : "#f87171", color: "#0B0F19", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "15px" }}
          >
            {tradeModal.type === "buy" ? "Confirm Buy" : "Confirm Sell"}
          </button>
        </div>
      </div>
    )}
    </>
  );
};

export default DashboardPage;
