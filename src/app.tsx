import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import Landing from "./routes/landing";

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
  return (
    <>
      <a href="#content" className="no-print sr-only z-50 bg-white p-3 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <ScrollToPlace />
      <Routes>
        <Route path="/" element={<Landing />} />
      </Routes>
    </>
  );
}
