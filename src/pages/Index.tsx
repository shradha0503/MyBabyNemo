import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import PricesSection from "@/components/PricesSection";
import HowItWorks from "@/components/HowItWorks";
import FAQSection from "@/components/FAQSection";

const Index = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace("#", "");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [location.hash]);

  return (
    <main>
      <HeroSection />
      <FeaturesSection />
      <PricesSection />
      <HowItWorks />
      <FAQSection />
    </main>
  );
};

export default Index;
