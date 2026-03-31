import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const mockNFTs = [
  { id: 1, title: "Cosmic Ape #2481", price: 2.5, currency: "ETH", blockchain: "Ethereum", owner: "0x1a2b...3c4d", image: "https://img.decrypt.co/insecure/rs:fit:3840:0:0:0/plain/https://cdn.decrypt.co/wp-content/uploads/2020/08/Webp.net-resizeimage-53-gID_6.jpg@webp" },
  { id: 2, title: "Pixel Dragon #891", price: 1.2, currency: "ETH", blockchain: "Ethereum", owner: "0x5e6f...7g8h", image: "https://preview.redd.it/breeze-of-skies-new-pixel-dragon-made-by-me-v0-z97cmkozhrze1.png?auto=webp&s=75153a77b946ef3b776ffa9a6a54abe1ab18f91e" },
  { id: 3, title: "Solana Punk #142", price: 45, currency: "SOL", blockchain: "Solana", owner: "Hx9k...mN2p", image: "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=400&h=400&fit=crop" },
  { id: 4, title: "Abstract Wave #77", price: 0.8, currency: "ETH", blockchain: "Ethereum", owner: "0x9i0j...1k2l", image: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400&h=400&fit=crop" },
  { id: 5, title: "BNB Lion #305", price: 3.2, currency: "BNB", blockchain: "BNB Chain", owner: "bnb1...xyz", image: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=400&h=400&fit=crop" },
  { id: 6, title: "Neon City #512", price: 1.7, currency: "ETH", blockchain: "Ethereum", owner: "0xAb...Cd", image: "https://images.unsplash.com/photo-1633957897986-70e83293f3ff?w=400&h=400&fit=crop" },
];

const CURRENCY_IDS: Record<string, string> = {
  ETH: "ethereum",
  SOL: "solana",
  BNB: "binancecoin",
};

const NFTPage = () => {
  const [blockchain, setBlockchain] = useState("all");
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [loadingPrices, setLoadingPrices] = useState(true);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const ids = Object.values(CURRENCY_IDS).join(",");
        const res = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`
        );
        const data = await res.json();
        setPrices({
          ETH: data.ethereum?.usd ?? 0,
          SOL: data.solana?.usd ?? 0,
          BNB: data.binancecoin?.usd ?? 0,
        });
      } catch {
        // fallback prices if API fails
        setPrices({ ETH: 3200, SOL: 140, BNB: 580 });
      } finally {
        setLoadingPrices(false);
      }
    };
    fetchPrices();
  }, []);

  const getUsdPrice = (price: number, currency: string) => {
    const rate = prices[currency] ?? 0;
    return (price * rate).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  };

  const filtered = blockchain === "all" ? mockNFTs : mockNFTs.filter((n) => n.blockchain === blockchain);

  return (
    <main
      className="min-h-screen pt-24 pb-12"
      style={{ background: "linear-gradient(135deg, #0B0F19 0%, #111827 100%)" }}
    >
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-center mb-2" style={{ color: "#00D4FF", textShadow: "0 0 10px rgba(0,212,255,0.4)" }}>
            NFT Marketplace
          </h1>
          <p className="text-center mb-2" style={{ color: "#C9D1D9" }}>
            Discover, collect, and trade unique digital assets
          </p>

          {/* Live price bar */}
          <div className="flex justify-center gap-6 mb-8">
            {Object.entries(prices).map(([sym, usd]) => (
              <div key={sym} style={{ color: "#6B7280", fontSize: "12px" }}>
                <span style={{ color: "#00D4FF", fontWeight: 600 }}>{sym}</span>
                {" "}
                {loadingPrices ? "..." : `$${usd.toLocaleString()}`}
              </div>
            ))}
          </div>

          {/* Filter */}
          <div className="flex justify-center mb-8">
            <Select value={blockchain} onValueChange={setBlockchain}>
              <SelectTrigger className="w-48 rounded-xl font-medium" style={{ backgroundColor: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.3)", color: "#00D4FF" }}>
                <SelectValue placeholder="Blockchain" />
              </SelectTrigger>
              <SelectContent className="rounded-xl" style={{ backgroundColor: "#111827", border: "1px solid rgba(0,212,255,0.3)" }}>
                <SelectItem value="all" style={{ color: "#C9D1D9" }}>All Chains</SelectItem>
                <SelectItem value="Ethereum" style={{ color: "#C9D1D9" }}>Ethereum</SelectItem>
                <SelectItem value="Solana" style={{ color: "#C9D1D9" }}>Solana</SelectItem>
                <SelectItem value="BNB Chain" style={{ color: "#C9D1D9" }}>BNB Chain</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {filtered.map((nft, i) => (
              <motion.div
                key={nft.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-2xl overflow-hidden group hover:scale-105 transition-all duration-500"
                style={{ backgroundColor: "rgba(17, 24, 39, 0.9)", border: "1px solid rgba(0,212,255,0.2)", boxShadow: "0 0 15px rgba(0,212,255,0.05)" }}
                onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 0 25px rgba(0,212,255,0.2)")}
                onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 0 15px rgba(0,212,255,0.05)")}
              >
                <div className="aspect-square overflow-hidden">
                  <img src={nft.image} alt={nft.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                </div>
                <div className="p-4" style={{ backgroundColor: "rgba(11, 15, 25, 0.8)" }}>
                  <h3 className="font-semibold mb-1" style={{ color: "#FFFFFF" }}>{nft.title}</h3>
                  <div className="text-xs mb-3" style={{ color: "#6B7280" }}>
                    {nft.blockchain} · Owner: {nft.owner}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium" style={{ color: "#6B7280" }}>Price</div>
                      <div className="font-bold" style={{ color: "#00D4FF" }}>
                        {nft.price} {nft.currency}
                      </div>
                      <div className="text-xs" style={{ color: "#4ade80" }}>
                        {loadingPrices ? "Loading..." : getUsdPrice(nft.price, nft.currency)}
                      </div>
                    </div>
                    <button
                      className="px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 hover:scale-105"
                      style={{ backgroundColor: "#00D4FF", color: "#0B0F19", boxShadow: "0 0 10px rgba(0,212,255,0.4)" }}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </main>
  );
};

export default NFTPage;
