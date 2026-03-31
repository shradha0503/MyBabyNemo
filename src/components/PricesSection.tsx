import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

interface CryptoPrice {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  icon: string;
}

const mockPrices: CryptoPrice[] = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", price: 67432.12, change24h: 2.34, icon: "₿" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", price: 3521.87, change24h: -1.12, icon: "Ξ" },
  { id: "solana", symbol: "SOL", name: "Solana", price: 178.45, change24h: 5.67, icon: "◎" },
  { id: "binancecoin", symbol: "BNB", name: "BNB", price: 612.33, change24h: 0.89, icon: "⬡" },
  { id: "tether", symbol: "USDT", name: "Tether", price: 1.00, change24h: 0.01, icon: "₮" },
];

const PricesSection = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>(mockPrices);

  return (
    <section id="prices" className="py-24 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Live <span className="gradient-text">Market Prices</span>
          </h2>
          <p className="text-muted-foreground">Real-time cryptocurrency prices updated continuously.</p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
          {prices.map((coin, i) => (
            <motion.div
              key={coin.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 hover:neon-glow transition-shadow duration-500 gradient-border"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full gradient-bg-solid flex items-center justify-center text-sm font-bold text-primary-foreground">
                  {coin.icon}
                </div>
                <div>
                  <div className="font-semibold text-sm">{coin.symbol}</div>
                  <div className="text-xs text-muted-foreground">{coin.name}</div>
                </div>
              </div>
              <div className="text-lg font-bold mb-1">${coin.price.toLocaleString()}</div>
              <div className={`flex items-center gap-1 text-sm ${coin.change24h >= 0 ? "text-neon-green" : "text-destructive"}`}>
                {coin.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {coin.change24h >= 0 ? "+" : ""}{coin.change24h}%
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricesSection;
