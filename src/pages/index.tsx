
import React from 'react';
import Header from '@/components/Header';
import FestBanner from '@/components/fest/FestBanner';
import Hero from '@/components/Hero';
import HomeGallery from '@/components/gallery/HomeGallery';
import { usePageScroll } from '@/lib/scroll';
import About from '@/components/About';
import Programs from '@/components/Programs';
import Events from '@/components/Events';
import Team from '@/components/Team';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';

const Index = () => {
  usePageScroll();

  return (
    <div className="min-h-screen">
      <Header />
      <FestBanner />
      <Hero />
      <About />
      <Events />
      <HomeGallery id="gallery" title="Straight from our events" />
      <Programs />
      <Team />
      <Contact />
      <Footer />
    </div>
  );
};

export default Index;