import React, { useState, useCallback, useEffect } from 'react';
import { CinematicIntro } from '../components/intro/CinematicIntro';
import { Navbar } from '../components/home/Navbar';
import { HeroSection } from '../components/home/HeroSection';
import { MarketplaceHomeShowcase } from '../components/home/MarketplaceHomeShowcase';
import { ServicesSection } from '../components/home/ServicesSection';
import { FeaturedProjectsSection } from '../components/home/FeaturedProjectsSection';
import { AboutSection } from '../components/home/AboutSection';
import { WhyChooseUsSection } from '../components/home/WhyChooseUsSection';
import { TestimonialsSection } from '../components/home/TestimonialsSection';
import { ContactSection } from '../components/home/ContactSection';
import { FloatingCompareDock } from '../components/marketplace/FloatingCompareDock';

const INTRO_SEEN_KEY = 'aurelia_intro_seen_session';

export const HomePage: React.FC = () => {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [consultInterest, setConsultInterest] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.title = 'AURELIA — Luxury Real Estate Marketplace, 3D Architecture & Interior OS';
  }, []);

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setShowIntro(true);
  }, []);

  const scrollToConsult = useCallback((interest?: string) => {
    if (interest) setConsultInterest(interest);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0]">
      {showIntro && <CinematicIntro onComplete={handleIntroComplete} />}

      <Navbar onReplayIntro={handleReplayIntro} />

      <main>
        <HeroSection onBookConsultation={scrollToConsult} />
        <MarketplaceHomeShowcase />
        <ServicesSection onSelectServiceForConsult={scrollToConsult} />
        <FeaturedProjectsSection onInquireProject={scrollToConsult} />
        <AboutSection />
        <WhyChooseUsSection />
        <TestimonialsSection />
      </main>

      <ContactSection
        preselectedInterest={consultInterest}
        onReplayIntro={handleReplayIntro}
      />

      <FloatingCompareDock />
    </div>
  );
};
