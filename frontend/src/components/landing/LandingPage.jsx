import Navbar from "./Navbar";
import HeroSection from "./HeroSection";
import FeaturesSection from "./FeaturesSection";
import HowItWorks from "./HowItWorks";
import AIShowcase from "./AIShowcase";
import SlackRecapPreview from "./SlackRecapPreview";
import FAQSection from "./FAQSection";
import CTASection from "./CTASection";
import Footer from "./Footer";
import "./landing.css";

export default function LandingPage() {
  return (
    <main className="meeting-home">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorks />
      <AIShowcase />
      <SlackRecapPreview />
      <FAQSection />
      <CTASection />
      <Footer />
    </main>
  );
}
