import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center pt-4 overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 gradient-bg opacity-50" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-neon-purple/10 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-neon-cyan/10 blur-[120px]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 mb-6">
              <Sparkles className="w-4 h-4 text-neon-cyan" />
              <span className="text-sm text-muted-foreground">Powered by AI & Blockchain</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Swap Crypto Instantly{" "}
              <span className="gradient-text">Smarter Trading Starts Here</span>
            </h1>

            <p className="text-lg text-muted-foreground mb-8 max-w-lg">
              Experience lightning-fast token swaps with AI-powered insights, live market data, and enterprise-grade security.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/swap">
                <Button size="lg" className="gradient-bg-solid hover:opacity-90 text-primary-foreground w-full sm:w-auto">
                  Start Swapping
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/nft">
                <Button size="lg" variant="outline" className="border-border/60 hover:bg-secondary w-full sm:w-auto">
                  Explore NFTs
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Floating Swap Mockup */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="hidden lg:block"
          >
            {/* Mascot */}
            <motion.div
              animate={{ y: [0, -12, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="flex justify-center mb-4"
            >
              <img
                src="/butterfly-mascot.png"
                alt="BabyNemo Mascot"
                style={{ width: "130px", height: "130px", objectFit: "contain", filter: "drop-shadow(0 0 24px rgba(0,212,255,0.7))" }}
              />
            </motion.div>
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="glass rounded-2xl p-6 neon-glow max-w-sm mx-auto gradient-border"
            >
              <div className="text-sm text-muted-foreground mb-4">Swap</div>
              <div className="glass rounded-xl p-4 mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-xs font-bold text-primary-foreground">₿</div>
                    <span className="font-medium">BTC</span>
                  </div>
                  <span className="text-2xl font-bold">1.00</span>
                </div>
              </div>
              <div className="flex justify-center my-2">
                <div className="w-8 h-8 rounded-full gradient-bg-solid flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 text-primary-foreground rotate-90" />
                </div>
              </div>
              <div className="glass rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold text-primary-foreground">Ξ</div>
                    <span className="font-medium">ETH</span>
                  </div>
                  <span className="text-2xl font-bold">15.42</span>
                </div>
              </div>
              <Button className="w-full gradient-bg-solid hover:opacity-90 text-primary-foreground">
                Swap Now
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
