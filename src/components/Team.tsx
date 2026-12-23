import { Linkedin } from 'lucide-react';
import Reveal from '@/components/Reveal';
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
  objectPosition?: string;
}

const facultyMembers: Member[] = [
  { id: 'f1', name: 'Saji Justus',     position: 'Nodal Officer',    image: sajiImg,   linkedin: null },
  { id: 'f2', name: 'Ameera Beegom J', position: 'Faculty Advisor',  image: ameeraImg, linkedin: null },
];

const teamMembers: Member[] = [
  { id: 1,  name: 'Rahul V K',          position: 'Student Lead',             image: rahulvk,   linkedin: 'https://www.linkedin.com/in/rahul-v-k/' },
  { id: 2,  name: 'Ishma T P',          position: 'Student Lead',             image: ishma,     linkedin: 'https://www.linkedin.com/in/ishma-tp-229770373/' },
  { id: 3,  name: 'Pardhiv Suresh M',   position: 'Technical Lead',           image: pardhiv,   linkedin: 'https://www.linkedin.com/in/pardhiv-suresh-m/' },
  { id: 4,  name: 'Dany Stephen V P',   position: 'Quality & Ops Lead',       image: dany,      linkedin: 'https://www.linkedin.com/in/dany-stephen' },
  { id: 5,  name: 'Aman Xavier',        position: 'Finance Lead',             image: aman,      linkedin: 'https://www.linkedin.com/in/aman-xavier', objectPosition: 'center 20%' },
  { id: 6,  name: 'Mohamed Suhail D',   position: 'Creative & Innovation',    image: suhail,    linkedin: 'https://www.linkedin.com/in/mohamed-suhail-d' },
  { id: 7,  name: 'Niveditha A S',      position: 'Community Lead',           image: niveditha, linkedin: 'https://www.linkedin.com/in/niveditha-a-s-' },
  { id: 8,  name: 'Gaori Nandhana D S', position: 'Women Ent. Lead',          image: gaori,     linkedin: 'https://www.linkedin.com/in/gaori-nandana-d-s' },
  { id: 9,  name: 'Abhin M Raj',        position: 'IPR Research Lead',        image: abhin,     linkedin: 'https://www.linkedin.com/in/abhinmraj' },
  { id: 10, name: 'Akhil M S',          position: 'Branding & Marketing',     image: akhil,     linkedin: 'https://www.linkedin.com/in/akhil-ams/' },
];

const MemberCard = ({ member }: { member: Member }) => (
  <figure className="group">
    <div className="aspect-[4/5] overflow-hidden rounded-[14px] bg-petrol/15">
      <img
        src={member.image}
        alt={member.name}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]"
        style={{ objectPosition: member.objectPosition || 'top' }}
      />
    </div>
    <figcaption className="mt-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h4 className="text-[0.9375rem] leading-snug [font-stretch:105%]">{member.name}</h4>
        <p className="mt-0.5 text-sm leading-snug text-steel">{member.position}</p>
      </div>
      {member.linkedin && (
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`LinkedIn of ${member.name}`}
          className="-mr-2 -mt-2.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-steel transition-colors hover:bg-ink hover:text-white"
        >
          <Linkedin size={16} />
        </a>
      )}
    </figcaption>
  </figure>
);

const Team = () => (
  <section id="team" className="section bg-mist text-ink">
    <div className="wrap">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <p className="font-semibold text-steel">Leadership</p>
          <h2 className="title mt-2 max-w-[13ch]">Meet the Minds Behind IEDC</h2>
        </Reveal>
        <Reveal delay={0.08}>
          <h3 className="mb-4 text-lg">Faculty</h3>
          <div className="grid max-w-[420px] grid-cols-2 gap-5">
            {facultyMembers.map((m) => <MemberCard key={m.id} member={m} />)}
          </div>
        </Reveal>
      </div>

      <h3 className="mb-4 mt-14 text-lg">Leads</h3>
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {teamMembers.map((m, i) => (
          <Reveal key={m.id} delay={(i % 5) * 0.05}><MemberCard member={m} /></Reveal>
        ))}
      </div>
    </div>
  </section>
);

export default Team;
