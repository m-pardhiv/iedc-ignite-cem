import { useId, type ReactElement, type ReactNode, cloneElement } from "react";
import { Link } from "react-router-dom";

/** A small page with one thing on it. */
export const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="grid min-h-screen place-items-center bg-mist px-5 py-16 text-ink">
    <div className="w-full max-w-[420px] rounded-[14px] bg-white p-6 sm:p-8">
      <h1 className="text-2xl">{title}</h1>
      {children}
      <Link to="/" className="mt-5 inline-flex min-h-[44px] items-center text-[0.9375rem] font-semibold underline underline-offset-4">Back to the site</Link>
    </div>
  </main>
);

/** A name, an input and what is wrong with it, tied together. */
export const Field = ({ label, hint, error, optional, className = "", children }: {
  label: string; hint?: string; error?: string; optional?: boolean; className?: string; children: ReactElement;
}) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}{optional && <span className="font-normal text-steel"> (optional)</span>}</label>
      {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": hint || error ? `${id}-note` : undefined })}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1.5 text-sm leading-snug ${error ? "font-semibold text-[#A81E16]" : "text-steel"}`}>{error || hint}</p>}
    </div>
  );
};

export const Panel = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <section className="rounded-[14px] bg-white p-5 sm:p-7">
    <h2 className="text-xl">{title}</h2>
    {text && <p className="mt-1 max-w-[62ch] text-[0.9375rem] leading-relaxed text-steel">{text}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

/** Stays at the bottom of the window while there is something to save. */
export const SaveBar = ({ children, status, error }: { children: ReactNode; status?: string; error?: string }) => (
  <div className="sticky bottom-0 z-20 -mx-5 mt-5 border-t border-ink/15 bg-paper px-5 py-3 sm:mx-0 sm:rounded-t-[14px] sm:border-x">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {children}
      <p role={error ? "alert" : "status"} className={`min-w-0 flex-1 basis-[180px] text-sm leading-snug ${error ? "font-semibold text-[#A81E16]" : "text-steel"}`}>{error || status}</p>
    </div>
  </div>
);

export const textButton = "inline-flex min-h-[44px] items-center gap-1.5 text-[0.9375rem] font-semibold underline underline-offset-4 disabled:opacity-50";
