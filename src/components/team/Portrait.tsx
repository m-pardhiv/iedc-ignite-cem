import { Linkedin } from "lucide-react";
import { FISSURE } from "@/components/lava/fissure";
import type { Member } from "./members";

/** Someone from the team: a large photo with their name in the foot of the frame. The whole portrait opens their LinkedIn. */
const Portrait = ({ member }: { member: Member }) => {
  const [left, top, width] = member.crop;
  const inside = (
    <span className="member-frame">
      <span className="member-photo">
        <img src={member.image} alt="" loading="lazy" decoding="async" draggable={false} style={{ width: `${100 / width}%`, translate: `${-left * 100}% ${-top * 100}%` }} />
      </span>
      <span className="member-words">
        <svg className="member-crack" viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path d={FISSURE} /></svg>
        <span className="member-name">{member.name}</span>
        <span className="member-role">{member.position}</span>
        {member.linkedin && <Linkedin size={17} className="member-in" aria-hidden="true" />}
      </span>
    </span>
  );
  return member.linkedin ? (
    <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="member" aria-label={`${member.name}, ${member.position}. Opens LinkedIn`}>{inside}</a>
  ) : <div className="member">{inside}</div>;
};

export default Portrait;
