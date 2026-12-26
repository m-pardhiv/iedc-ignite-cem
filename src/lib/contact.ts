/** Where the public can reach IEDC. */
export const IEDC_EMAIL = "iedcignitecem@gmail.com";
export const IEDC_INSTAGRAM = "https://www.instagram.com/iedc.ignite/";

export interface Message {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Hidden from people. Only a spam robot fills it in. */
  website: string;
}

/**
 * Straight into the inbox above, through formsubmit.co. It needs no account: the first message ever sent makes it
 * email that inbox a link to confirm, and it delivers once that is pressed. Throws if the message was not accepted.
 */
export async function sendMessage({ name, email, subject, message, website }: Message) {
  const res = await fetch(`https://formsubmit.co/ajax/${IEDC_EMAIL}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    // The names with an underscore are FormSubmit's own settings. _replyto makes Reply answer the visitor.
    body: JSON.stringify({ name, email, subject, message, _subject: `[Website] ${subject} from ${name.trim()}`, _replyto: email, _template: "table", _honey: website }),
    signal: AbortSignal.timeout(20000),
  });
  const answer = await res.json();
  // It answers with the word "true", not the value.
  if (!res.ok || String(answer.success) !== "true") throw new Error(answer.message || "Not sent");
}

/** The same message, ready to send from the visitor's own mail. Phones get their mail app, as Gmail's web page can't be filled in there. */
export function draftLink({ name, email, subject, message }: Message) {
  const su = encodeURIComponent(`${subject} from ${name.trim()}`), body = encodeURIComponent(`${message.trim()}\n\n${name.trim()}\n${email.trim()}`);
  return matchMedia("(pointer: coarse)").matches
    ? `mailto:${IEDC_EMAIL}?subject=${su}&body=${body}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(IEDC_EMAIL)}&su=${su}&body=${body}`;
}
