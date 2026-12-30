import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import Landing from "./routes/landing";

const loaders = {
  counter: () => import("./routes/counter"),
  receipt: () => import("./routes/receipt"),
  books: () => import("./routes/books"),
  audit: () => import("./routes/audit"),
  copy: () => import("./routes/copy"),
};
const Counter = lazy(loaders.counter);
const Receipt = lazy(loaders.receipt);
const Books = lazy(loaders.books);
const Audit = lazy(loaders.audit);
const Copy = lazy(loaders.copy);

/** The router does not scroll to "#section" links or back to the top by itself. */
function ScrollToPlace() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const target = pathname === "/" && hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function App() {
  // Fetch the rest once the first screen is up, so the demo survives a lost network.
  useEffect(() => {
    const timer = setTimeout(() => {
      Object.values(loaders).forEach((load) => void load().catch(() => undefined));
      void import("./worker/client").then(({ startEngineWorker }) => startEngineWorker()).catch(() => undefined);
      void import("./qr/decode").then(({ loadDecoder }) => loadDecoder()).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <a href="#content" className="no-print sr-only z-50 bg-white p-3 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <ScrollToPlace />
      <Suspense fallback={<div className="min-h-dvh bg-paper" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/counter" element={<Counter />} />
          <Route path="/receipt" element={<Receipt />} />
          <Route path="/books" element={<Books />} />
          <Route path="/audit" element={<Audit />} />
          <Route path="/copy" element={<Copy />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
