import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

type Step = "method" | "otp-send" | "otp-verify" | "set-pin" | "login-pin" | "email-login" | "email-register";

const inputStyle = {
  width: "100%",
  padding: "12px 16px",
  borderRadius: "12px",
  border: "1px solid rgba(0,212,255,0.3)",
  backgroundColor: "rgba(255,255,255,0.05)",
  color: "#FFFFFF",
  fontSize: "15px",
  outline: "none",
};

const cardStyle = {
  backgroundColor: "rgba(17,24,39,0.95)",
  border: "1px solid rgba(0,212,255,0.3)",
  boxShadow: "0 0 40px rgba(0,212,255,0.1)",
  borderRadius: "24px",
  padding: "36px",
  width: "100%",
  maxWidth: "420px",
};

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const [step, setStep] = useState<Step>("method");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [hasPin, setHasPin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Password strength checker
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { label: "", color: "", width: "0%" };
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNum = /[0-9]/.test(pwd);
    const validLen = pwd.length >= 8 && pwd.length <= 10;
    const score = [hasUpper, hasLower, hasNum, validLen].filter(Boolean).length;
    if (score <= 1) return { label: "Weak", color: "#f87171", width: "25%" };
    if (score === 2) return { label: "Fair", color: "#fb923c", width: "50%" };
    if (score === 3) return { label: "Medium", color: "#facc15", width: "75%" };
    return { label: "Strong", color: "#4ade80", width: "100%" };
  };

  const startTimer = () => {
    setOtpTimer(40);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOtpTimer(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const go = (s: Step) => { setError(""); setSuccess(""); setStep(s); };

  const handleSuccess = (token: string) => {
    localStorage.removeItem("auth_token"); // clear any stale token first
    localStorage.setItem("auth_token", token);
    const dest = redirectTo?.startsWith("/") ? redirectTo : "/dashboard";
    window.location.href = dest; // hard redirect so DashboardPage re-mounts fresh
  };

  const sendOtp = async () => {
    if (!mobile) return setError("Mobile number required");
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to send OTP");
      setSuccess("OTP sent! Check backend console (dev mode)");
      // In dev mode, backend returns the OTP directly
      if (data.dev_otp) {
        setOtp(data.dev_otp);
        setSuccess(`Dev mode: OTP is ${data.dev_otp}`);
      }
      startTimer();
      go("otp-verify");
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    if (!otp) return setError("Enter OTP");
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile, otp_code: otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid OTP");
      setHasPin(data.has_pin);
      go(data.has_pin ? "login-pin" : "set-pin");
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const setNewPin = async () => {
    if (pin.length !== 4) return setError("PIN must be 4 digits");
    if (pin !== confirmPin) return setError("PINs do not match");
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/set-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile, pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to set PIN");
      handleSuccess(data.token);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const loginWithPin = async () => {
    if (!pin) return setError("Enter PIN");
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/login-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile, pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Invalid PIN");
      handleSuccess(data.token);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const emailLogin = async () => {
    if (!email || !password) return setError("Email and password are required");
    if (!email.includes("@")) return setError("Enter a valid email address");
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Login failed");
      handleSuccess(data.token);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const emailRegister = async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      handleSuccess(data.token);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const btnPrimary = {
    width: "100%", padding: "13px", borderRadius: "12px", fontWeight: "700" as const,
    backgroundColor: "#00D4FF", color: "#0B0F19", border: "none", cursor: "pointer",
    fontSize: "15px", boxShadow: "0 0 20px rgba(0,212,255,0.4)",
  };

  const btnSecondary = {
    width: "100%", padding: "13px", borderRadius: "12px", fontWeight: "600" as const,
    backgroundColor: "transparent", color: "#00D4FF",
    border: "1px solid rgba(0,212,255,0.4)", cursor: "pointer", fontSize: "15px",
  };

  const Label = ({ children }: { children: string }) => (
    <label style={{ display: "block", color: "#C9D1D9", fontSize: "13px", marginBottom: "6px", fontWeight: "500" }}>
      {children}
    </label>
  );

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #0B0F19 0%, #111827 100%)", padding: "20px" }}>
      <div style={cardStyle}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <img
            src="/butterfly-mascot.png"
            alt="BabyNemo"
            style={{ width: "90px", height: "90px", objectFit: "contain", margin: "0 auto 8px", display: "block", filter: "drop-shadow(0 0 16px rgba(0,212,255,0.6))", animation: "butterflyFloat 3s ease-in-out infinite" }}
          />
          <style>{`
            @keyframes butterflyFloat {
              0%, 100% { transform: translateY(0px) rotate(-2deg); filter: drop-shadow(0 0 16px rgba(0,212,255,0.6)); }
              50% { transform: translateY(-10px) rotate(2deg); filter: drop-shadow(0 0 24px rgba(0,212,255,0.9)); }
            }
          `}</style>
          <h1 style={{ fontSize: "26px", fontWeight: "800", color: "#00D4FF", margin: 0 }}>BabyNemo</h1>
          <p style={{ color: "#6B7280", fontSize: "13px", marginTop: "4px" }}>Secure Crypto Wallet</p>
        </div>

        {/* Error / Success */}
        {error && <div style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.4)", borderRadius: "10px", padding: "10px 14px", color: "#f87171", fontSize: "13px", marginBottom: "16px" }}>{error}</div>}
        {success && <div style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.4)", borderRadius: "10px", padding: "10px 14px", color: "#4ade80", fontSize: "13px", marginBottom: "16px" }}>{success}</div>}

        {/* STEP: Choose method */}
        {step === "method" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", marginBottom: "4px" }}>Sign In</h2>
            <p style={{ color: "#6B7280", fontSize: "13px", marginBottom: "8px" }}>Choose how you want to login</p>
            <button style={btnPrimary} onClick={() => go("otp-send")}>
              📱 Login with Mobile OTP
            </button>
            <button style={btnSecondary} onClick={() => go("email-login")}>
              📧 Login with Email
            </button>
            <div style={{ textAlign: "center", marginTop: "8px" }}>
              <span style={{ color: "#6B7280", fontSize: "13px" }}>New here? </span>
              <button onClick={() => go("email-register")} style={{ background: "none", border: "none", color: "#00D4FF", cursor: "pointer", fontSize: "13px", fontWeight: "600" }}>
                Create Account
              </button>
            </div>
          </div>
        )}

        {/* STEP: Send OTP */}
        {step === "otp-send" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <button onClick={() => go("method")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Enter Mobile Number</h2>
            <p style={{ color: "#6B7280", fontSize: "13px", margin: 0 }}>We'll send a 6-digit OTP to verify</p>
            <div>
              <Label>Mobile Number</Label>
              <input style={inputStyle} type="tel" placeholder="Enter your valid mobile number" value={mobile} onChange={e => setMobile(e.target.value)}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <button style={btnPrimary} onClick={sendOtp} disabled={loading}>
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </div>
        )}

        {/* STEP: Verify OTP */}
        {step === "otp-verify" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <button onClick={() => go("otp-send")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Enter OTP</h2>
            <p style={{ color: "#6B7280", fontSize: "13px", margin: 0 }}>6-digit code sent to <span style={{ color: "#00D4FF" }}>{mobile}</span></p>
            <div>
              <Label>OTP Code</Label>
              <input style={{ ...inputStyle, letterSpacing: "8px", fontSize: "22px", textAlign: "center" }} type="text" maxLength={6} placeholder="------" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <button style={btnPrimary} onClick={verifyOtp} disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
            <div style={{ textAlign: "center" }}>
              {otpTimer > 0 ? (
                <span style={{ color: "#6B7280", fontSize: "13px" }}>
                  Resend OTP in <span style={{ color: "#00D4FF", fontWeight: "700" }}>{otpTimer}s</span>
                </span>
              ) : (
                <button style={{ background: "none", border: "none", color: "#00D4FF", cursor: "pointer", fontSize: "13px", fontWeight: "600" }} onClick={() => { sendOtp(); }}>
                  Resend OTP
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP: Set PIN */}
        {step === "set-pin" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Set Your PIN</h2>
            <p style={{ color: "#6B7280", fontSize: "13px", margin: 0 }}>Create a 4-digit PIN for quick login</p>
            <div>
              <Label>4-Digit PIN</Label>
              <input style={{ ...inputStyle, letterSpacing: "8px", fontSize: "22px", textAlign: "center" }} type="password" maxLength={4} placeholder="••••" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <div>
              <Label>Confirm PIN</Label>
              <input style={{ ...inputStyle, letterSpacing: "8px", fontSize: "22px", textAlign: "center" }} type="password" maxLength={4} placeholder="••••" value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <button style={btnPrimary} onClick={setNewPin} disabled={loading}>
              {loading ? "Setting PIN..." : "Set PIN & Login"}
            </button>
          </div>
        )}

        {/* STEP: Login with PIN */}
        {step === "login-pin" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Enter PIN</h2>
            <p style={{ color: "#6B7280", fontSize: "13px", margin: 0 }}>Welcome back! Enter your 4-digit PIN</p>
            <div>
              <Label>PIN</Label>
              <input style={{ ...inputStyle, letterSpacing: "8px", fontSize: "22px", textAlign: "center" }} type="password" maxLength={4} placeholder="••••" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <button style={btnPrimary} onClick={loginWithPin} disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
            <button style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "13px" }} onClick={() => go("otp-send")}>
              Forgot PIN? Login with OTP
            </button>
          </div>
        )}

        {/* STEP: Email Login */}
        {step === "email-login" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <button onClick={() => go("method")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Email Login</h2>
            <div>
              <Label>Email</Label>
              <input style={inputStyle} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <div>
              <Label>Password</Label>
              <div style={{ position: "relative" }}>
                <input style={{ ...inputStyle, paddingRight: "44px" }} type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)}
                  onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
                <button onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              {password && (() => {
                const s = getPasswordStrength(password);
                return (
                  <div style={{ marginTop: "8px" }}>
                    <div style={{ height: "4px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: s.width, backgroundColor: s.color, transition: "width 0.3s", borderRadius: "4px" }} />
                    </div>
                    <div style={{ fontSize: "11px", color: s.color, marginTop: "4px" }}>Strength: {s.label}</div>
                  </div>
                );
              })()}
              <p style={{ color: "#6B7280", fontSize: "11px", marginTop: "6px" }}>Never share your password</p>
            </div>
            <button style={btnPrimary} onClick={emailLogin} disabled={loading}>
              {loading ? "Logging in..." : "Sign In"}
            </button>
          </div>
        )}

        {/* STEP: Email Register */}
        {step === "email-register" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <button onClick={() => go("method")} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", textAlign: "left", fontSize: "13px", padding: 0 }}>← Back</button>
            <h2 style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: "700", margin: 0 }}>Create Account</h2>
            <div>
              <Label>Full Name</Label>
              <input style={inputStyle} type="text" placeholder="Enter your full name" value={name} onChange={e => setName(e.target.value)}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <div>
              <Label>Email</Label>
              <input style={inputStyle} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}
                onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
            </div>
            <div>
              <Label>Password</Label>
              <div style={{ position: "relative" }}>
                <input style={{ ...inputStyle, paddingRight: "44px" }} type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)}
                  onFocus={e => (e.target.style.borderColor = "#00D4FF")} onBlur={e => (e.target.style.borderColor = "rgba(0,212,255,0.3)")} />
                <button onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              {/* Password strength bar */}
              {password && (() => {
                const s = getPasswordStrength(password);
                return (
                  <div style={{ marginTop: "8px" }}>
                    <div style={{ height: "4px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: s.width, backgroundColor: s.color, transition: "width 0.3s, background-color 0.3s", borderRadius: "4px" }} />
                    </div>
                    <div style={{ fontSize: "11px", color: s.color, marginTop: "4px" }}>Strength: {s.label}</div>
                    <div style={{ fontSize: "11px", color: "#6B7280", marginTop: "2px" }}>Must be 8-10 chars with uppercase, lowercase & number</div>
                  </div>
                );
              })()}
              <p style={{ color: "#6B7280", fontSize: "11px", marginTop: "6px" }}>Never share your password</p>
            </div>
            <button style={btnPrimary} onClick={emailRegister} disabled={loading}>
              {loading ? "Creating..." : "Create Account"}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
