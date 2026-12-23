import React, { useState } from 'react';
import { Check, Clock, Instagram, Mail, MapPin, Send } from 'lucide-react';
import Reveal from '@/components/Reveal';

const infoCards = [
  { icon: MapPin, label: "Visit Us", value: "College Of Engineering Muttathara, 695017" },
  { icon: Clock, label: "Office Hours", value: "Mon–Fri: 9 AM–6 PM  ·  Sat: 10 AM–4 PM" },
  { icon: Mail, label: "Email Us", value: "support@iedc.edu.in", href: "mailto:support@iedc.edu.in" },
];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium text-white/85">{label}</span>
    {children}
  </label>
);

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', subject: 'General Inquiry', message: ''
  });
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('https://formspree.io/f/meaqjrav', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          subject: formData.subject,
          message: formData.message,
        }),
      });
      if (res.ok) {
        setStatus('success');
        setFormData({ name: '', email: '', subject: 'General Inquiry', message: '' });
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <section id="contact" className="section bg-petrol text-white">
      <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
        <Reveal>
          <p className="font-semibold text-white/75">Get In Touch</p>
          <h2 className="title mt-2">Let's Build Together.</h2>
          <p className="lede mt-4 max-w-[42ch] text-white/85">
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
          <a href="https://www.instagram.com/iedc.ignite/" target="_blank" rel="noopener noreferrer" className="btn btn-line mt-9">
            <Instagram size={17} /> Follow on Instagram
          </a>
        </Reveal>

        <Reveal delay={0.08} className="rounded-[14px] bg-ink p-6 md:p-9">
          <h3 className="text-xl">Send a Message</h3>
          {status === 'success' ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center" role="status">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-flame text-ink"><Check size={22} /></span>
              <h4 className="mt-2 text-xl">Message Sent!</h4>
              <p className="text-white/80">We'll get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="mt-6 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Your Name">
                  <input type="text" className="field" placeholder="Jane Doe" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} required />
                </Field>
                <Field label="Email Address">
                  <input type="email" className="field" placeholder="jane@example.com" value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} required />
                </Field>
              </div>
              <Field label="Subject">
                <select className="field" value={formData.subject} onChange={e => setFormData(p => ({ ...p, subject: e.target.value }))}>
                  <option>General Inquiry</option>
                  <option>Startup Consultation</option>
                </select>
              </Field>
              <Field label="Message">
                <textarea rows={4} className="field resize-none" placeholder="Tell us about your idea or question..." value={formData.message} onChange={e => setFormData(p => ({ ...p, message: e.target.value }))} required />
              </Field>
              {status === 'error' && (
                <p className="text-sm font-semibold text-gold" role="alert">Something went wrong. Please try again.</p>
              )}
              <button type="submit" disabled={status === 'sending'} className="btn btn-flame w-full disabled:opacity-70">
                {status === 'sending' ? 'Sending…' : 'Send Message'} <Send size={15} />
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;
