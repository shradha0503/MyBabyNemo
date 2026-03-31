import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    q: "What is a crypto swap?",
    a: "A crypto swap allows you to exchange one cryptocurrency for another directly, without needing to sell one first and then buy another. It's faster and more efficient than traditional exchanges.",
  },
  {
    q: "Is NemoCrypto secure?",
    a: "Yes, NemoCrypto uses enterprise-grade encryption, secure authentication, and follows industry best practices. Your funds and data are protected at every step.",
  },
  {
    q: "Which tokens are supported?",
    a: "We support major cryptocurrencies including Bitcoin (BTC), Ethereum (ETH), Solana (SOL), BNB, USDT, and many more. New tokens are added regularly.",
  },
  {
    q: "How do NFTs work on NemoCrypto?",
    a: "Our NFT marketplace lets you browse, buy, and collect digital assets across multiple blockchains. Each NFT is verified and stored securely on-chain.",
  },
  {
    q: "What fees does NemoCrypto charge?",
    a: "We charge a minimal trading fee of 0.3% per swap. There are no hidden fees, deposit charges, or withdrawal costs. What you see is what you get.",
  },
];

const FAQSection = () => {
  return (
    <section id="faq" className="py-24 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto"
        >
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`item-${i}`}
                className="glass rounded-xl border-border/50 px-6 overflow-hidden"
              >
                <AccordionTrigger className="text-left hover:no-underline text-foreground">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQSection;
