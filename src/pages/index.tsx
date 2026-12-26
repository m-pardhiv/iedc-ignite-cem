
import { lazy, Suspense } from 'react';
import Header from '@/components/Header';
import Landing from '@/components/landing/Landing';
import Intro from '@/components/intro/Intro';
import HomeGallery from '@/components/gallery/HomeGallery';
import { usePageScroll } from '@/lib/scroll';
import Events from '@/components/Events';
import Team from '@/components/Team';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import { useFlight } from '@/lib/flight';

const RocketFlight = lazy(() => import('@/components/three/RocketFlight'));

const Index = () => {
  usePageScroll();
  const fly = useFlight();

  return (
    <div className="relative min-h-screen">
      <Header />
      <Landing />
      <Intro />
      <Events />
      <HomeGallery id="gallery" title="*Sparks* We Captured" />
      <Team />
      <Contact />
      <Footer />
      {fly && <Suspense><RocketFlight /></Suspense>}
    </div>
  );
};

export default Index;