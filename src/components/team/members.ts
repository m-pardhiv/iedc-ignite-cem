import rahulvk from "@/assets/images/team/rahul.webp";
import ishma from "@/assets/images/team/ishma.webp";
import pardhiv from "@/assets/images/team/pardhiv.webp";
import dany from "@/assets/images/team/dany.webp";
import aman from "@/assets/images/team/aman.webp";
import suhail from "@/assets/images/team/suhail.webp";
import niveditha from "@/assets/images/team/niveditha.webp";
import gaori from "@/assets/images/team/gaori.webp";
import abhin from "@/assets/images/team/abhin.webp";
import akhil from "@/assets/images/team/akhil.webp";
import sajiImg from "@/assets/images/team/saji.webp";
import deviImg from "@/assets/images/team/devi-dath.webp";

export interface Member {
  id: string | number;
  name: string;
  position: string;
  image: string;
  linkedin: string | null;
  /**
   * The part of the photo to show, as shares of it: its left edge, its top edge, and how much of the width.
   * The frame is 4:5. Put the face a little above the middle. A photo on plain white may start above its own top.
   */
  crop: [left: number, top: number, width: number];
}

export const faculty: Member[] = [
  { id: 'f1', name: 'Saji Justus',     position: 'Nodal Officer',    image: sajiImg,   linkedin: null, crop: [0, 0, 1] },
  { id: 'f2', name: 'Devi Dath',       position: 'Faculty Advisor',  image: deviImg,   linkedin: null, crop: [0.04, -0.15, 0.92] },
];

export const leads: Member[] = [
  { id: 1,  name: 'Rahul V K',          position: 'Student Lead',             image: rahulvk,   linkedin: 'https://www.linkedin.com/in/rahul-v-k/', crop: [0.05, 0.119, 0.95] },
  { id: 2,  name: 'Ishma T P',          position: 'Student Lead',             image: ishma,     linkedin: 'https://www.linkedin.com/in/ishma-tp-229770373/', crop: [0, 0.048, 1] },
  { id: 3,  name: 'Pardhiv Suresh M',   position: 'Technical Lead',           image: pardhiv,   linkedin: 'https://www.linkedin.com/in/pardhiv-suresh-m/', crop: [0, 0, 1] },
  { id: 4,  name: 'Dany Stephen V P',   position: 'Quality & Ops Lead',       image: dany,      linkedin: 'https://www.linkedin.com/in/dany-stephen', crop: [0.05, 0.07, 0.95] },
  { id: 5,  name: 'Aman Xavier',        position: 'Finance Lead',             image: aman,      linkedin: 'https://www.linkedin.com/in/aman-xavier', crop: [0.36, 0.304, 0.64] },
  { id: 6,  name: 'Mohamed Suhail D',   position: 'Creative & Innovation',    image: suhail,    linkedin: 'https://www.linkedin.com/in/mohamed-suhail-d', crop: [0, 0, 1] },
  { id: 7,  name: 'Niveditha A S',      position: 'Community Lead',           image: niveditha, linkedin: 'https://www.linkedin.com/in/niveditha-a-s-', crop: [0.024, 0, 0.892] },
  { id: 8,  name: 'Gaori Nandhana D S', position: 'Women Ent. Lead',          image: gaori,     linkedin: 'https://www.linkedin.com/in/gaori-nandana-d-s', crop: [0, 0.133, 1] },
  { id: 9,  name: 'Abhin M Raj',        position: 'IPR Research Lead',        image: abhin,     linkedin: 'https://www.linkedin.com/in/abhinmraj', crop: [0, 0.119, 1] },
  { id: 10, name: 'Akhil M S',          position: 'Branding & Marketing',     image: akhil,     linkedin: 'https://www.linkedin.com/in/akhil-ams/', crop: [0, 0.077, 1] },
];
