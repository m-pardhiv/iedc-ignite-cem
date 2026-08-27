// Shared events data — single source of truth for PastEvents listing + EventDetail route

import eve3 from '../assets/images/eve3.jpg';
import eve1 from '../assets/images/IMG_7370.jpg';
import eve6 from '../assets/images/subled.jpeg';
import eve7 from '../assets/images/women.jpeg';
import sihImage from '../assets/images/sih.jpg';
import iedcSummitImage from '../assets/images/iedc-summit-2026.png';

// Gallery images
import galleryEve3 from '../assets/images/eve3.jpg';
import galleryImg7368 from '../assets/images/IMG_7368.jpg';
import galleryImg7374 from '../assets/images/IMG_7374.jpg';
import galleryImg7370 from '../assets/images/IMG_7370.jpg';
import galleryEve1 from '../assets/images/eve1.jpg';
import galleryEve2 from '../assets/images/eve2.jpg';
import galleryImg7454 from '../assets/images/IMG_7454.jpg';

// Leaders in the making images
import leadersMain from '../assets/images/leaders-main.jpeg';

// Dynamic image loading for galleries from the root images/ folder
const leadersGlob = import.meta.glob('../../images/leaders in the making/*.{jpeg,jpg,png,webp}', { eager: true, import: 'default' });
const foundHerGlob = import.meta.glob('../../images/foundher/*.{jpeg,jpg,png,webp}', { eager: true, import: 'default' });

const generateGalleryImages = (globObj: Record<string, unknown>, prefix: string) => {
  const heights = [350, 280, 420, 300, 360, 330, 380, 290, 410, 340, 370, 260, 460];
  return Object.values(globObj).map((imgUrl, i) => ({
    id: `${prefix}-${i + 1}`,
    img: imgUrl as string,
    height: heights[i % heights.length],
  }));
};

const leadersDynamicGallery = generateGalleryImages(leadersGlob, 'leaders');
const foundHerDynamicGallery = generateGalleryImages(foundHerGlob, 'foundher');

export interface GalleryImage {
  id: string;
  img: string;
  height: number;
  title?: string;
}

export interface EventData {
  id: number;
  slug: string;
  title: string;
  date: string;
  time: string;
  category: string;
  guest: string;
  description: string;
  mainImage: string;
  highlights: string[];
  color: string;
  galleryImages: GalleryImage[];
  isUpcoming?: boolean;
  externalLink?: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export const pastEventsData: EventData[] = [
  {
    id: 1,
    slug: slugify('IEDC Inauguration & Ideation Summit'),
    title: 'IEDC Inauguration & Ideation Summit',
    date: 'Nov 10, 2024',
    time: '09:30 AM - 04:30 PM',
    category: 'Inauguration',
    guest: 'Dr. Elizabeth Thomas (Director of Tech Innovations)',
    description:
      'The official launch of the IEDC Venture Hub at CEM, celebrated with an inspiring keynote panel. This landmark session defined the goals and operational roadmap for our new student-led incubation facilities.',
    mainImage: eve3,
    highlights: [
      'Official launch of the new Incubation Lab workspace',
      'Interactive panel discussing student entrepreneurship funding',
      'Showcased 10+ student-led hardware/software prototypes',
      '500+ student attendees from multiple engineering streams',
    ],
    color: 'from-orange-500 to-red-500',
    galleryImages: [
      { id: 'inaug-1', img: galleryEve3,    height: 380, title: 'Inauguration Stage' },
      { id: 'inaug-2', img: galleryImg7368, height: 280, title: 'Keynote Address' },
      { id: 'inaug-3', img: galleryImg7374, height: 460, title: 'Panel Discussion' },
      { id: 'inaug-4', img: galleryImg7370, height: 320, title: 'Student Showcase' },
    ],
  },

  {
    id: 3,
    slug: 'smart-india-hackathon-2026',
    title: 'Smart India Hackathon 2026',
    date: 'Sep 04, 2026',
    time: 'Continuous (48 Hours)',
    category: 'Hackathon',
    guest: 'Internal/External Technical Evaluators',
    description:
      'A national-level hackathon where innovative teams collaborate to solve real-world challenges using technology. Teams of 6 members (at least one female candidate mandatory).',
    mainImage: sihImage,
    highlights: [
      '22 functional prototypes deployed across Web, Mobile & IoT',
      '₹25K+ worth of seed funding and cash awards distributed',
      'Top 3 winning teams admitted to the IEDC incubation track',
      'Mentoring feedback provided by senior software engineers',
    ],
    color: 'from-purple-500 to-pink-500',
    isUpcoming: true,
    externalLink: 'https://www.sih.gov.in/',
    galleryImages: [],
  },

  {
    id: 7,
    slug: 'iedc-summit-2026',
    title: 'IEDC Summit 2026',
    date: 'Sep 28, 2026',
    time: '09:00 AM onwards',
    category: 'Summit',
    guest: 'Kerala\'s top student innovators & entrepreneurs',
    description:
      'Asia\'s largest summit for aspiring entrepreneurs. IEDC Summit 2026 brings together Kerala\'s boldest student innovators for a day of ideas, ventures, and meaningful connections — under the theme "Innovation Beyond the Future".',
    mainImage: iedcSummitImage,
    highlights: [
      'Asia\'s largest student entrepreneurship summit',
      'Hosted at Sahrdaya College of Engineering & Technology, Kodakara',
      'Inspiring keynotes, startup pitches & networking sessions',
      'Connect with innovators, mentors & venture builders from across Kerala',
    ],
    color: 'from-blue-600 to-indigo-700',
    isUpcoming: true,
    externalLink: 'https://iedcsummit.in/',
    galleryImages: [],
  },

  {
    id: 5,
    slug: 'sub-led-selection',
    title: 'Leaders in the Making',
    date: 'July 16, 2026',
    time: '10:00 AM - 04:00 PM',
    category: 'Networking',
    guest: 'Akshara V Prabhath, Technology Fellow, KSUM',
    description:
      'Every leader, every founder, every changemaker started exactly where you are right now, with one decision to show up. IEDC Ignite kicks off this year\'s journey of innovation and entrepreneurship, and it starts with you. Whether you have an idea, a spark, or just curiosity, this is where it begins.',
    mainImage: leadersMain,
    highlights: [
      'Learn from someone who\'s walked the path of entrepreneurship',
      'Welcome Akshara V Prabhath to share insights, experience, and guidance',
      'Guidance for every student ready to build something of their own',
      'This is your chance to ask, learn, and get inspired directly — don\'t just attend, engage',
    ],
    color: 'from-teal-500 to-emerald-500',
    galleryImages: leadersDynamicGallery,
  },

  {
    id: 6,
    slug: 'foundher',
    title: 'FoundHer',
    date: 'August 7, 2026',
    time: '10:00 AM - 12:00 PM',
    category: 'Networking & Women Empowerment',
    guest: 'Sandy Pillai, Founder & Creative Head of Polka Dots',
    description:
      'FoundHer is an inspiring networking and women empowerment session designed to connect, motivate, and empower students through leadership, mentorship, and innovation.',
    mainImage: eve7,
    highlights: [
      'Networking with an experienced entrepreneur and creative leader',
      'Empowering women to take initiative and contribute to campus growth',
      'Strengthening teamwork and leadership skills',
      'Creating opportunities for women to showcase their talents and ideas',
    ],
    color: 'from-pink-500 to-rose-500',
    galleryImages: foundHerDynamicGallery,
  },
];

export function getEventBySlug(slug: string): EventData | undefined {
  return pastEventsData.find((e) => e.slug === slug);
}
