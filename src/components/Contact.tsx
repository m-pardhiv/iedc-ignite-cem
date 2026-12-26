import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Check, Instagram, Mail, MapPin, Send } from "lucide-react";
import EmberField from "@/components/EmberField";
import LavaRocks, { type RockSpot } from "@/components/LavaRocks";
import StoneText from "@/components/lava/StoneText";
import Reveal from "@/components/Reveal";
import LandingPad from "@/components/flight/LandingPad";
import { draftLink, IEDC_EMAIL, IEDC_INSTAGRAM, sendMessage, type Message } from "@/lib/contact";

const infoCards = [
  { icon: MapPin, label: "Visit Us", value: "College of Engineering Muttathara, 695017" },
  { icon: Mail, label: "Email Us", value: IEDC_EMAIL, href: `mailto:${IEDC_EMAIL}` },
];

/** Carries on from the rocks beside the team. */
const rocks: RockSpot[] = [
  { look: "b", side: "right", y: 0.2, x: 0.3, size: 0.42 },
  { look: "c", side: "left", y: 0.62, x: 0.25, size: 0.42 },
];

/** Dark where the team ends. The footer below has its own edge. */
const EDGES = "linear-gradient(var(--ink), rgb(6 33 42 / 0) 11rem)";

const blank: Message = { name: "", email: "", subject: "General Inquiry", message: "", website: "" };

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium text-white/85">{label}</span>
    {children}
  </label>
);

const Contact = () => {
  const [form, setForm] = useState(blank);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const fill = (k: keyof Message) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      await sendMessage(form);
      setForm(blank);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="stage-bg section overflow-hidden [--gx:46%] [--gy:62%]" style={{ "--edges": EDGES } as CSSProperties}>
      <EmberField count={18} />
      <LavaRocks spots={rocks} />
      <div className="wrap relative grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
        <div className="relative">
          <Reveal>
            <h2 className="title title-lava"><StoneText>{"Let's Build *Together.*"}</StoneText></h2>
            <p className="lede mt-5 max-w-[42ch] text-white/85">
              Ready to start your entrepreneurial journey? We're here every step of the way.
            </p>
            <dl className="mt-9 space-y-5">
              {infoCards.map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex gap-4">
                  <Icon size={19} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                  <div>
                    <dt className="text-sm text-white/75">{label}</dt>
                    <dd className="mt-0.5 font-medium">{href ? <a href={href} className="underline decoration-white/40 underline-offset-4 hover:decoration-white">{value}</a> : value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <a href={IEDC_INSTAGRAM} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-9">
              <Instagram size={17} /> Follow on Instagram
            </a>
          </Reveal>
          <LandingPad stop="contact" className="!absolute bottom-0 right-0 [--u:0.4px] lg:bottom-2 lg:right-0 lg:[--u:0.72px]" />
        </div>

        {/* Cut at the corners like the team's portraits. */}
        <Reveal delay={0.08} className="cut-panel p-6 md:p-9">
          <h3 className="text-xl">Send a Message</h3>
          {status === "sent" ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center" role="status">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-flame text-ink"><Check size={22} /></span>
              <h4 className="mt-2 text-xl">Message Sent!</h4>
              <p className="text-white/80">We'll get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Your Name"><input type="text" className="field" placeholder="Jane Doe" autoComplete="name" maxLength={100} {...fill("name")} required /></Field>
                <Field label="Email Address"><input type="email" className="field" placeholder="jane@example.com" autoComplete="email" maxLength={200} {...fill("email")} required /></Field>
              </div>
              <Field label="Subject">
                <select className="field" {...fill("subject")}>
                  <option>General Inquiry</option>
                  <option>Startup Consultation</option>
                </select>
              </Field>
              <Field label="Message">
                <textarea rows={4} className="field resize-none" placeholder="Tell us about your idea or question..." maxLength={1500} {...fill("message")} required />
              </Field>
              <input type="text" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" {...fill("website")} />
              {status === "error" && <p className="text-sm font-semibold text-gold" role="alert">That didn't go through. Try again, or <a href={draftLink(form)} target="_blank" rel="noopener noreferrer" className="underline decoration-white/50 underline-offset-4 hover:decoration-white">send it from your own email</a>.</p>}
              <button type="submit" disabled={status === "sending"} className="btn btn-flame w-full disabled:opacity-70">
                {status === "sending" ? "Sending…" : "Send Message"} <Send size={15} />
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;
