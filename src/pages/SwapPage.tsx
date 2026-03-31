import { useState } from "react";
import { ArrowDownUp, ChevronDown, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { useNemoToken } from "@/hooks/useNemoToken";

const tokens = [
  { symbol: "NEMO", name: "BabyNemo", icon: "🐠", price: 0.05 },
  { symbol: "BTC", name: "Bitcoin", icon: "₿", price: 6214326.27 },
  { symbol: "ETH", name: "Ethereum", icon: "Ξ", price: 187598.76 },
  { symbol: "SOL", name: "Solana", icon: "◎", price: 7964.46 },
  { symbol: "BNB", name: "BNB", icon: "⬡", price: 57156.80 },
  { symbol: "USDT", name: "Tether", icon: "₮", price: 90.90 },
];

const SwapPage = () => {
  const [fromToken, setFromToken] = useState(tokens[0]);
  const [toToken, setToToken] = useState(tokens[1]);
  const [fromAmount, setFromAmount] = useState("");
  const [showFromDropdown, setShowFromDropdown] = useState(false);
  const [showToDropdown, setShowToDropdown] = useState(false);
  const [swapMsg, setSwapMsg] = useState("");

  const { account, balance, loading: walletLoading, connect } = useNemoToken();

  const rate = fromToken.price / toToken.price;
  const toAmount = fromAmount ? (parseFloat(fromAmount) * rate).toFixed(6) : "";

  const handleSwapTokens = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount("");
  };

  const TokenDropdown = ({
    selected,
    onSelect,
    show,
    setShow,
    exclude,
  }: {
    selected: typeof tokens[0];
    onSelect: (t: typeof tokens[0]) => void;
    show: boolean;
    setShow: (v: boolean) => void;
    exclude: string;
  }) => (
    <div className="relative">
      <button
        onClick={() => setShow(!show)}
        className="flex items-center gap-2 rounded-xl px-3 py-2 transition-all duration-300"
        style={{
          backgroundColor: "rgba(0,212,255,0.1)",
          border: "1px solid rgba(0,212,255,0.3)",
          color: "#00D4FF",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(0,212,255,0.2)")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(0,212,255,0.1)")}
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ backgroundColor: "#00D4FF", color: "#0B0F19" }}
        >
          {selected.icon}
        </div>
        <span className="font-medium">{selected.symbol}</span>
        <ChevronDown className="w-4 h-4" />
      </button>
      {show && (
        <div
          className="absolute top-full mt-2 left-0 z-20 rounded-xl p-2 w-48 shadow-xl"
          style={{
            backgroundColor: "#111827",
            border: "1px solid rgba(0,212,255,0.3)",
            boxShadow: "0 0 20px rgba(0,212,255,0.15)",
          }}
        >
          {tokens.filter((t) => t.symbol !== exclude).map((t) => (
            <button
              key={t.symbol}
              onClick={() => { onSelect(t); setShow(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg transition-all duration-300"
              style={{ color: "#C9D1D9" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(0,212,255,0.1)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ backgroundColor: "#00D4FF", color: "#0B0F19" }}
              >
                {t.icon}
              </div>
              <span className="text-sm font-medium">{t.symbol}</span>
              <span className="text-xs ml-auto" style={{ color: "#6B7280" }}>{t.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <main
      className="min-h-screen pt-24 pb-12"
      style={{ background: "linear-gradient(135deg, #0B0F19 0%, #111827 100%)" }}
    >
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md mx-auto"
        >
          <h1 className="text-3xl font-bold text-center mb-2" style={{ color: "#00D4FF", textShadow: "0 0 10px rgba(0,212,255,0.4)" }}>
            Swap Tokens
          </h1>
          <p className="text-center mb-8" style={{ color: "#C9D1D9" }}>
            Exchange your crypto assets instantly
          </p>

          {/* Wallet Connect Bar */}
          <div style={{ backgroundColor: "rgba(17,24,39,0.8)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: "14px", padding: "14px 18px", marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {account ? (
              <>
                <div>
                  <div style={{ color: "#6B7280", fontSize: "12px" }}>Connected</div>
                  <div style={{ color: "#00D4FF", fontSize: "13px", fontFamily: "monospace" }}>{account.slice(0, 6)}...{account.slice(-4)}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: "#6B7280", fontSize: "12px" }}>NEMO Balance</div>
                  <div style={{ color: "#4ade80", fontSize: "16px", fontWeight: "700" }}>{parseFloat(balance).toFixed(2)} NEMO</div>
                </div>
              </>
            ) : (
              <button onClick={connect} disabled={walletLoading} style={{ width: "100%", padding: "10px", backgroundColor: "rgba(0,212,255,0.15)", color: "#00D4FF", border: "1px solid rgba(0,212,255,0.4)", borderRadius: "10px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>
                {walletLoading ? "Connecting..." : "🦊 Connect MetaMask to see NEMO balance"}
              </button>
            )}
          </div>

          <div
            className="rounded-2xl p-6"
            style={{
              backgroundColor: "rgba(17, 24, 39, 0.9)",
              border: "1px solid rgba(0,212,255,0.3)",
              boxShadow: "0 0 30px rgba(0,212,255,0.1)",
            }}
          >
            {/* From */}
            <div className="mb-2">
              <div className="text-sm mb-2 font-medium" style={{ color: "#C9D1D9" }}>You Pay</div>
              <div
                className="rounded-xl p-4"
                style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(0,212,255,0.2)" }}
              >
                <div className="flex items-center gap-3">
                  <TokenDropdown
                    selected={fromToken}
                    onSelect={setFromToken}
                    show={showFromDropdown}
                    setShow={setShowFromDropdown}
                    exclude={toToken.symbol}
                  />
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={fromAmount}
                    onChange={(e) => setFromAmount(e.target.value)}
                    className="border-0 bg-transparent text-right text-2xl font-bold focus-visible:ring-0 p-0"
                    style={{ color: "#FFFFFF" }}
                  />
                </div>
              </div>
            </div>

            {/* Swap button */}
            <div className="flex justify-center -my-1 relative z-10">
              <button
                onClick={handleSwapTokens}
                className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110"
                style={{
                  backgroundColor: "#00D4FF",
                  boxShadow: "0 0 15px rgba(0,212,255,0.5)",
                }}
              >
                <ArrowDownUp className="w-4 h-4" style={{ color: "#0B0F19" }} />
              </button>
            </div>

            {/* To */}
            <div className="mb-4">
              <div className="text-sm mb-2 font-medium" style={{ color: "#C9D1D9" }}>You Receive</div>
              <div
                className="rounded-xl p-4"
                style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(0,212,255,0.2)" }}
              >
                <div className="flex items-center gap-3">
                  <TokenDropdown
                    selected={toToken}
                    onSelect={setToToken}
                    show={showToDropdown}
                    setShow={setShowToDropdown}
                    exclude={fromToken.symbol}
                  />
                  <div className="flex-1 text-right text-2xl font-bold" style={{ color: "#6B7280" }}>
                    {toAmount || "0.00"}
                  </div>
                </div>
              </div>
            </div>

            {/* Rate */}
            {fromAmount && (
              <div className="flex items-center gap-1 text-sm mb-4 px-1 font-medium" style={{ color: "#6B7280" }}>
                <Info className="w-3 h-3" />
                1 {fromToken.symbol} = {rate.toFixed(6)} {toToken.symbol}
              </div>
            )}

            <button
              onClick={() => {
                if (!fromAmount) return;
                setSwapMsg(`✅ Swapped ${fromAmount} ${fromToken.symbol} → ${toAmount} ${toToken.symbol}`);
                setFromAmount("");
                setTimeout(() => setSwapMsg(""), 3000);
              }}
              className="w-full h-12 text-base rounded-xl font-semibold transition-all duration-300 hover:scale-105"
              style={{
                backgroundColor: "#00D4FF",
                color: "#0B0F19",
                boxShadow: "0 0 20px rgba(0,212,255,0.4)",
              }}
            >
              {fromAmount ? "Swap Now" : "Enter an amount"}
            </button>
            {swapMsg && (
              <div style={{ marginTop: "12px", backgroundColor: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.4)", borderRadius: "10px", padding: "10px 14px", color: "#4ade80", fontSize: "13px", textAlign: "center" }}>
                {swapMsg}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
};

export default SwapPage;
