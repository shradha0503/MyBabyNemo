import { useNavigate } from "react-router-dom";

export default function AccountPage() {
  const navigate = useNavigate();
  return (
    <main style={{ minHeight: "100vh", paddingTop: "96px", backgroundColor: "#EDE8F5" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "0 20px" }}>
        <h1 style={{ fontSize: "32px", fontWeight: "bold", color: "#3D52A0" }}>Account</h1>
        <p style={{ color: "#8697C4", margin: "8px 0 32px" }}>Manage your profile and wallet settings.</p>
        <div style={{ backgroundColor: "white", borderRadius: "16px", padding: "32px", border: "1px solid #ADBBDA" }}>
          <p style={{ color: "#3D52A0" }}>Account settings coming soon.</p>
          <button
            onClick={() => navigate("/dashboard")}
            style={{ marginTop: "16px", padding: "10px 24px", backgroundColor: "#3D52A0", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "600" }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </main>
  );
}
