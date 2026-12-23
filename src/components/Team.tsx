import { Linkedin } from 'lucide-react';
import EmberField from '@/components/EmberField';
import Reveal from '@/components/Reveal';
import { useFlight } from '@/lib/flight';
import { getLenis } from '@/lib/lenis';
import '@/components/journey/journey.css';
import rahulvk from '../assets/images/rahul.jpg';
import ishma from '../assets/images/ishma.jpg';
import pardhiv from '../assets/images/pardhiv.jpg';
import dany from '../assets/images/dany.jpg';
import aman from '../assets/images/AMAN.jpg';
import suhail from '../assets/images/suhail.jpg';
import niveditha from '../assets/images/niveditha.jpg';
import gaori from '../assets/images/gaori.jpg';
import abhin from '../assets/images/abhin.jpg';
import akhil from '../assets/images/akhil.jpg';
import sajiImg from '../assets/images/SAJI.jpg';
import ameeraImg from '../assets/images/Ameera-Beegum.jpg';

interface Member {
  id: string | number;
  name: string;
  position: string;
  image: string;
  linkedin: string | null;
  /** Where the square frame sits on the photo, so the head lands in the middle. */
  focus: string;
  /** Only for a photo whose head is too near the edge to centre by position alone. */
  zoom?: number;
}

const facultyMembers: Member[] = [
  { id: 'f1', name: 'Saji Justus',     position: 'Nodal Officer',    image: sajiImg,   linkedin: null, focus: '50% 0%' },
  { id: 'f2', name: 'Ameera Beegom J', position: 'Faculty Advisor',  image: ameeraImg, linkedin: null, focus: '50% 0%' },
];

const teamMembers: Member[] = [
  { id: 1,  name: 'Rahul V K',          position: 'Student Lead',             image: rahulvk,   linkedin: 'https://www.linkedin.com/in/rahul-v-k/', focus: '50% 30%' },
  { id: 2,  name: 'Ishma T P',          position: 'Student Lead',             image: ishma,     linkedin: 'https://www.linkedin.com/in/ishma-tp-229770373/', focus: '50% 16%' },
  { id: 3,  name: 'Pardhiv Suresh M',   position: 'Technical Lead',           image: pardhiv,   linkedin: 'https://www.linkedin.com/in/pardhiv-suresh-m/', focus: '50% 0%' },
  { id: 4,  name: 'Dany Stephen V P',   position: 'Quality & Ops Lead',       image: dany,      linkedin: 'https://www.linkedin.com/in/dany-stephen', focus: '50% 45%' },
  { id: 5,  name: 'Aman Xavier',        position: 'Finance Lead',             image: aman,      linkedin: 'https://www.linkedin.com/in/aman-xavier', focus: '50% 48%', zoom: 1.75 },
  { id: 6,  name: 'Mohamed Suhail D',   position: 'Creative & Innovation',    image: suhail,    linkedin: 'https://www.linkedin.com/in/mohamed-suhail-d', focus: '50% 12%' },
  { id: 7,  name: 'Niveditha A S',      position: 'Community Lead',           image: niveditha, linkedin: 'https://www.linkedin.com/in/niveditha-a-s-', focus: '50% 0%' },
  { id: 8,  name: 'Gaori Nandhana D S', position: 'Women Ent. Lead',          image: gaori,     linkedin: 'https://www.linkedin.com/in/gaori-nandana-d-s', focus: '50% 36%' },
  { id: 9,  name: 'Abhin M Raj',        position: 'IPR Research Lead',        image: abhin,     linkedin: 'https://www.linkedin.com/in/abhinmraj', focus: '50% 31%' },
  { id: 10, name: 'Akhil M S',          position: 'Branding & Marketing',     image: akhil,     linkedin: 'https://www.linkedin.com/in/akhil-ams/', focus: '50% 29%' },
];

const MemberCard = ({ member }: { member: Member }) => (
  <figure className="group flex h-full flex-col overflow-hidden rounded-[14px] bg-petrol transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:bg-petrol2 motion-reduce:transform-none">
    <div className="aspect-square overflow-hidden bg-petrol2">
      <div className="h-full w-full origin-right" style={member.zoom ? { transform: `scale(${member.zoom})` } : undefined}>
        <img
          src={member.image}
          alt={member.name}
          loading="lazy"
          className="h-full w-full object-cover"
          style={{ objectPosition: member.focus }}
        />
      </div>
    </div>
    <figcaption className="flex flex-1 items-start justify-between p-3 sm:gap-1 sm:p-4">
      <div className="min-w-0">
        <h4 className="text-[0.9375rem] leading-snug [font-stretch:100%] sm:[font-stretch:105%]">{member.name}</h4>
        <p className="mt-1 text-sm leading-snug text-white/75">{member.position}</p>
      </div>
      {member.linkedin && (
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`LinkedIn of ${member.name}`}
          className="-mr-2.5 -mt-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-gold transition-colors hover:bg-flame hover:text-ink focus-visible:-outline-offset-2"
        >
          <Linkedin size={16} aria-hidden="true" />
        </a>
      )}
    </figcaption>
  </figure>
);

/** Heading and faculty share the leads' five columns, so every card lines up. Pointing at one person dims the rest. */
const Team = () => {
  const fly = useFlight();
  return (
  <section id="team" className="stage-bg section overflow-hidden [--gx:70%] [--gy:36%]">
    <EmberField />
    <div className="wrap people">
      <div className="grid gap-x-4 gap-y-10 lg:grid-cols-5">
        <div className="relative flex flex-col lg:col-span-3">
          <Reveal>
            <p className="font-semibold text-white/75">Leadership</p>
            <h2 className="title mt-2 max-w-[13ch]">Meet the Minds Behind IEDC</h2>
          </Reveal>
          {/* Where the rocket's trip down the page ends. */}
          {fly && (
            <button
              onClick={() => { const top = document.getElementById('intro'); if (top) getLenis()?.scrollTo(top, { duration: 4 }); }}
              className="group absolute -right-1 bottom-0 origin-bottom-right scale-[0.42] rounded-3xl lg:static lg:ml-[48%] lg:mt-auto lg:w-max lg:scale-100"
              aria-label="Fly the rocket back up to the start"
            >
              <span id="touchdown" className="touchdown block"><span className="foot" /><span className="top" /><span className="mark" /></span>
            </button>
          )}
        </div>
        <Reveal delay={0.08} className="lg:col-span-2">
          <h3 className="mb-4 text-lg">Faculty</h3>
          <div className="grid grid-cols-2 gap-4 sm:max-w-[460px] lg:max-w-none">
            {facultyMembers.map((m) => <MemberCard key={m.id} member={m} />)}
          </div>
        </Reveal>
      </div>

      <h3 className="mb-4 mt-12 text-lg">Leads</h3>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {teamMembers.map((m, i) => (
          <Reveal key={m.id} delay={(i % 5) * 0.05}><MemberCard member={m} /></Reveal>
        ))}
      </div>
    </div>
  </section>
  );
};

export default Team;
