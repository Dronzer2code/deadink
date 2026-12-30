import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { AnimatedCode } from "@/components/animated-code";
import { AppShell } from "@/components/app-shell";
import { ArrowButton } from "@/components/arrow-button";
import { CopyActions } from "@/components/copy-actions";
import { Scanner, type CameraState, type Problem } from "@/components/scanner";
import { readCopyInfo } from "@/engine/copy";
import { count, dayAndTime } from "@/lib/format";
import { erase, load, save } from "@/store/storage";

/** Kept apart from the demo stores: this is the customer's phone, not the office. */
const KEY = "my-copy";

const PROBLEMS: Record<Problem, string> = {
  image: "Nothing was found in this file. Try another one.",
  code: "This code is not from DeadInk.",
  repeat: "",
  unfinished: "That was only part of a copy. Film the moving code, or load the whole GIF or file.",
};

/** The customer's side: collect the moving code, keep it, and show it to an auditor later. */
export default function MyCopy() {
  const { hash } = useLocation();
  const [copy, setCopy] = useState<Uint8Array | null>(null);
  const [loading, setLoading] = useState(true);
  const [camera, setCamera] = useState<CameraState>("off");
  const [problem, setProblem] = useState("");
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    void load<Uint8Array>(KEY).then((saved) => {
      // Opened from a code: the customer is here for the new copy, not the old one.
      if (saved && hash.length < 2) setCopy(saved);
      setLoading(false);
    });
  }, [hash]);

  const keep = useCallback((next: Uint8Array) => {
    if (!readCopyInfo(next)) return setProblem(PROBLEMS.unfinished);
    setProblem("");
    setCopy(next);
    void save(KEY, next);
  }, []);

  const info = copy && readCopyInfo(copy);
  return (
    <AppShell title="My Copy" intro="Keep the whole locked book on your phone. You cannot read it, but an auditor can use it to bring everything back." note="Simulated records. The copy is kept only on this device.">
      {loading ? null : copy && info ? (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-[17px]">
          <section aria-label="Saved copy" className="bg-white p-6 lg:p-10">
            <h2 className="text-[32px] leading-9 lg:text-[48px] lg:leading-[52.8px]">{count(info.count, "entry", "entries")} saved. They are locked.</h2>
            <p className="mt-4 text-body text-copy">Made {dayAndTime(info.time)}. Later entries are not in it.</p>
            <p className="mt-2 text-body text-copy">Save it as a file too. Phones sometimes clear what a browser keeps.</p>
            <div className="mt-8 text-copy"><CopyActions copy={copy} count={info.count} /></div>
            <button
              type="button" className="mt-4 h-11 text-ui underline underline-offset-4"
              onClick={() => { setCopy(null); setShowing(false); void erase(KEY); }}
            >
              Remove from this browser
            </button>
          </section>
          <section aria-label="Show to the auditor" className="on-dark flex flex-col items-center justify-center gap-6 bg-royal p-4 py-8 text-white md:p-8">
            {showing ? (
              <>
                <h2 className="text-card">Let the auditor film this.</h2>
                <div className="w-full max-w-[480px]"><AnimatedCode copy={copy} label={`Moving code with ${info.count} locked entries`} /></div>
                <ArrowButton variant="ghost" onClick={() => setShowing(false)}>Hide the code</ArrowButton>
              </>
            ) : (
              <>
                <p className="max-w-[36ch] text-center text-body">After an attack, this copy alone brings back all {count(info.count, "entry", "entries")}.</p>
                <ArrowButton variant="white" onClick={() => setShowing(true)}>Show it to the auditor</ArrowButton>
              </>
            )}
          </section>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-[17px] desk:grid-cols-[552px_1fr]">
          <Scanner
            camera={camera} onCamera={setCamera} onCopy={keep} first={hash.length > 1 ? hash : undefined}
            onReceipts={() => setProblem("This is a paper receipt. Film the moving code to keep the whole book.")}
            onProblem={(kind) => setProblem(PROBLEMS[kind])} hint="Point it at the moving code on the counter."
          />
          <section aria-label="What to do" className="bg-white p-6 lg:p-10">
            <h2 className="text-[32px] leading-9 lg:text-[48px] lg:leading-[52.8px]">{hash.length > 1 ? "Almost there." : "Film the moving code."}</h2>
            <p className="mt-4 text-body text-copy">Start the camera and hold it on the counter's screen until the bar is full. You can start at any moment, and missed pictures do not matter.</p>
            <p className="mt-2 text-body text-copy">Nothing is sent over the internet.</p>
            <p role="status" className="mt-6 min-h-6 text-body font-semibold text-danger">{problem}</p>
          </section>
        </div>
      )}
    </AppShell>
  );
}
