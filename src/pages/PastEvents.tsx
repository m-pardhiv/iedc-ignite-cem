import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Award, Sparkles, Clock, Users, ArrowRight } from "lucide-react";

// Image imports matching the repository assets
import eve3 from '../assets/images/eve3.jpg';
import eve2 from '../assets/images/eve2.jpg';
import eve4 from '../assets/images/IMG_7481 (1).jpg';
import eve1 from '../assets/images/IMG_7370.jpg';
import eve5 from '../assets/images/IMG_7454.jpg';
import eve6 from '../assets/images/subled.jpeg';
import eve7 from '../assets/images/women.jpeg';


const pastEventsData = [
  {
    id: 1,
    title: "IEDC Inauguration & Ideation Summit",
    date: "Nov 10, 2024",
    time: "09:30 AM - 04:30 PM",
    category: "Inauguration",
    guest: "Dr. Elizabeth Thomas (Director of Tech Innovations)",
    description: "The official launch of the IEDC Venture Hub at CEM, celebrated with an inspiring keynote panel. This landmark session defined the goals and operational roadmap for our new student-led incubation facilities.",
    mainImage: eve3,
    highlights: [
      "Official launch of the new Incubation Lab workspace",
      "Interactive panel discussing student entrepreneurship funding",
      "Showcased 10+ student-led hardware/software prototypes",
      "500+ student attendees from multiple engineering streams"
    ],
    color: "from-orange-500 to-red-500"
  },
  {
    id: 2,
    title: "Talk Session: Scaling Products to Market",
    date: "Nov 18, 2024",
    time: "02:00 PM - 04:00 PM",
    category: "Talk Session",
    guest: "Mr. Anand Sen (Founder, ScaleUp Labs)",
    description: "A deep-dive technical session focused on modern startup methodologies. Students learned concrete techniques for validating ideas, building Minimum Viable Products (MVPs), and positioning products for seed funding.",
    mainImage: eve4,
    highlights: [
      "Learned core product-market fit frameworks used by tech startups",
      "In-depth Q&A regarding venture capital funding channels",
      "150+ prospective student founders attended",
      "Practical interactive validation checklist distributed"
    ],
    color: "from-blue-500 to-indigo-500"
  },
  {
    id: 3,
    title: "48-Hour Innovation Hackathon",
    date: "Dec 05, 2024",
    time: "Continuous (48 Hours)",
    category: "Hackathon",
    guest: "Internal/External Technical Evaluators",
    description: "An intensive round-the-clock innovation sprint. Student teams worked tirelessly to design, build, and deploy software and hardware prototypes aimed at solving real-world civic and ecological challenges.",
    mainImage: eve1,
    highlights: [
      "22 functional prototypes deployed across Web, Mobile & IoT",
      "₹25K+ worth of seed funding and cash awards distributed",
      "Top 3 winning teams admitted to the IEDC incubation track",
      "Mentoring feedback provided by senior software engineers"
    ],
    color: "from-purple-500 to-pink-500"
  },
  {
    id: 4,
    title: "Entrepreneur Networking Fest",
    date: "Dec 12, 2024",
    time: "05:00 PM - 08:30 PM",
    category: "Networking",
    guest: "Alumni Founders & Local Business leaders",
    description: "A dynamic networking evening created to connect our active student developers with experienced mentors, local angel investors, and successful startup builders from the alumni community.",
    mainImage: eve5,
    highlights: [
      "Structured speed-mentoring sessions matching students to mentors",
      "5 formal long-term mentorship agreements signed",
      "Interactive pitch feedback panel featuring 12 startups",
      "Open dinner and networking session for business collaboration"
    ],
    color: "from-teal-500 to-emerald-500"
  },
    {
    id: 5,
    title: "SUB LED SELECTION",
    date: "JULY 23, 2026",
    time: ":00 PM - 04:00 PM",
    category: "Networking",
    guest: "Internal/External Technical Evaluators",
    description: "A passionate team of student leaders working together to drive innovation, strengthen collaboration, and create meaningful opportunities across the campus community..",
    mainImage: eve6,
    highlights: [
      "Selected student leaders across key operational and creative verticals",
      "Established dedicated sub-leads for branding, operations, technology, and community",
      "Structured speed-mentoring sessions matching students to mentors",
      "Strengthened team coordination through focused leadership responsibilities",
      "Empowered student leaders to drive initiatives and support organizational growth",
    ],
    color: "from-teal-500 to-emerald-500"
  },
    {
    id: 6,
    title: "FoundHer",
    date: "AUGUST 7, 2026",
    time: "10:00 PM - 12:00 PM",
    category: "Networking & women empowerment",
    guest: " Sandy Pillai,Founder & Creative Head of Polka Dots ",
    description: "FoundHer is an inspiring networking and women empowerment session designed to connect, motivate, and empower students through leadership, mentorship, and innovation",
    mainImage: eve7,
    highlights: [
      "Networking with an experienced entrepreneur and creative leader",
      "Empowering womens to take initiative and contribute to campus growth",
      "Strengthening teamwork and leadership skills",
      "Creating opportunities for women to showcase their talents and ideas.",
    ],
    color: "from-teal-500 to-emerald-500"
  }


];

const PastEvents = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative overflow-hidden pb-20">
      {/* Background Graphics */}
      <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-orange-500/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-20 left-0 w-[400px] h-[400px] rounded-full bg-orange-600/5 blur-[120px] pointer-events-none" />

      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-[#0a0a0a]/80 backdrop-blur-md border-b border-white/10 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:border-orange-500/40 hover:text-orange-400 transition-all font-medium text-sm text-white/80"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <span className="text-xs font-mono text-orange-400 tracking-widest uppercase bg-orange-500/10 border border-orange-500/30 px-3 py-1 rounded">
            IEDC // Archive
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 relative z-10">
        
        {/* Title Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 text-orange-400 text-sm font-medium mb-6">
            Past Events Gallery
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6">
            Relive Our <span className="text-orange-500">Journey</span>
          </h1>
          <p className="text-lg text-white/60 max-w-2xl mx-auto">
            Explore the workshops, bootcamps, hackathons, and networking sessions that have fueled the innovation ecosystem at CEM.
          </p>
        </motion.div>

        {/* Detailed Events Grid */}
        <div className="space-y-24">
          {pastEventsData.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 55 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="group relative grid lg:grid-cols-12 gap-8 items-center bg-white/[0.02] border border-white/5 hover:border-white/10 p-6 sm:p-8 rounded-3xl transition-all"
            >
              {/* Subtle top color bar */}
              <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-3xl bg-gradient-to-r ${event.color}`} />

              {/* Photos Section (Left Side) */}
              <div className="lg:col-span-6 space-y-4">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 group-hover:border-orange-500/30 transition-all">
                  <img
                    src={event.mainImage}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                </div>
                
                {/* Secondary Image if exists (Grid of 2) */}
                {event.secondaryImage && (
                  <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/10 group-hover:border-orange-500/30 transition-all">
                    <img
                      src={event.secondaryImage}
                      alt={`${event.title} Secondary`}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                  </div>
                )}
              </div>

              {/* Details Section (Right Side) */}
              <div className="lg:col-span-6 space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold border border-orange-500/30 bg-orange-500/10 text-orange-400">
                    {event.category}
                  </span>
                  <div className="flex items-center gap-1.5 text-white/50 text-xs font-mono">
                    <Calendar className="w-3.5 h-3.5 text-orange-500/70" />
                    <span>{event.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/50 text-xs font-mono">
                    <Clock className="w-3.5 h-3.5 text-orange-500/70" />
                    <span>{event.time}</span>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold group-hover:text-orange-400 transition-colors">
                  {event.title}
                </h2>

                {event.guest && (
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-2.5">
                    <Users className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-white/40">Special Guest / Speaker</p>
                      <p className="text-sm font-semibold text-white/80">{event.guest}</p>
                    </div>
                  </div>
                )}

                <p className="text-white/60 leading-relaxed text-sm sm:text-base">
                  {event.description}
                </p>

                {/* Key Outcomes / Highlights list */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-orange-500" />
                    <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-orange-400/80">Key Highlights & Outcomes</h4>
                  </div>
                  <ul className="grid sm:grid-cols-1 gap-2.5">
                    {event.highlights.map((highlight, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-white/50">
                        <Sparkles className="w-3.5 h-3.5 text-orange-500/50 flex-shrink-0 mt-1" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA to join Hub */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mt-32 p-8 sm:p-12 rounded-3xl bg-white/5 border border-white/10 text-center relative overflow-hidden"
        >
          <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-orange-500/10 blur-xl pointer-events-none" />
          <h3 className="text-2xl sm:text-3xl font-bold mb-4">Be a Part of Our Next Chapter!</h3>
          <p className="text-white/60 max-w-xl mx-auto mb-8 text-sm sm:text-base">
            Don't just watch history happen — help build it. Sign up to get notified of upcoming workshops, hackathons, and funding calls.
          </p>
          <button
            onClick={() => navigate("/register")}
            className="inline-flex items-center gap-2 px-8 py-4 bg-orange-500 text-black font-bold rounded-xl hover:bg-orange-400 transition-colors shadow-lg shadow-orange-500/20 text-base"
          >
            Join IEDC Now
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>

      </main>
    </div>
  );
};

export default PastEvents;
