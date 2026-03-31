import { Zap, Brain, BarChart3, Shield } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Zap,
    title: "Instant Conversion",
    description: "Swap tokens in seconds with optimized routing and minimal slippage.",
  },
  {
    icon: Brain,
    title: "AI Guidance",
    description: "Get real-time trading insights powered by advanced AI models.",
  },
  {
    icon: BarChart3,
    title: "Live Market Prices",
    description: "Track real-time prices for top cryptocurrencies with interactive charts.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Enterprise-grade security with end-to-end encryption and privacy.",
  },
];

const FeaturesSection = () => {
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Why Choose <span className="gradient-text">NemoCrypto</span>?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Built for traders who demand speed, security, and intelligence.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 group hover:neon-glow transition-shadow duration-500 gradient-border"
            >
              <div className="w-12 h-12 rounded-xl gradient-bg-solid flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <feature.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
