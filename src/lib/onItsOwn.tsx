import { lazy, Suspense, useState, type ComponentType } from "react";

/**
 * A page that is its own download. `fetch` gets it ready ahead of time, and after that it opens
 * without the blank moment that React's own lazy always has.
 */
export function onItsOwn(load: () => Promise<{ default: ComponentType }>) {
  let Ready: ComponentType | undefined;
  const get = () => load().then((m) => { Ready = m.default; return m; });
  const Later = lazy(get);
  const Page = () => {
    // Chosen once, so a page never starts over halfway.
    const [Now] = useState<ComponentType>(() => Ready ?? Later);
    return <Suspense fallback={<div className="min-h-screen bg-ink" />}><Now /></Suspense>;
  };
  return Object.assign(Page, { fetch: () => void get().catch(() => undefined) });
}
