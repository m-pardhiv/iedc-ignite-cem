
import React from 'react';
import Header from '@/components/Header';
import Landing from '@/components/landing/Landing';
import Hero from '@/components/Hero';
import HomeGallery from '@/components/gallery/HomeGallery';
import { usePageScroll } from '@/lib/scroll';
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
      <Landing />
      <Hero />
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