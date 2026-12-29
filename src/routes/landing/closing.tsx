import { Link } from "react-router";
import { ArrowLink } from "@/components/arrow-button";
import { Lines, Mark } from "@/components/brand";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";
import { place } from "./place";

const QUESTIONS = [
  { question: "Why no AI?", answer: "A missing deposit has to be proved, not predicted.", slot: "q1", x: 40 },
  { question: "Why not just make a backup?", answer: "Do that too. But a crooked office controls its own backup. It doesn't control ten thousand pockets.", slot: "q2", x: 496.7 },
  { question: "Why not blockchain?", answer: "This works on paper, offline, with no network to trust. It also gives the original entry back.", slot: "q3", x: 953.3 },
];

export function Questions() {
  const at = place(0, 5690);
  const inCard = place(0, 0);
  return (
    <section id="questions" aria-labelledby="questions-title" className="bg-white">
      <div className="canvas px-4 py-14 md:px-6 lg:px-8 desk:h-[944px] desk:p-0">
        <Reveal className="abs text-center" style={at(320, 5750.4, 800)}>
          <h2 id="questions-title" className="text-[40px] leading-[1.1] text-heading md:text-[48px] lg:text-[52px] desk:text-h2">
            <Lines text={["Hard Questions,", "Honest Answers"]} />
          </h2>
        </Reveal>
        <p className="abs mx-auto mt-5 max-w-[507px] text-center text-body text-copy desk:mt-0 desk:max-w-none" style={at(420, 5917.6, 600)}>
          <Lines text={["DeadInk has no customers yet, so there are no reviews to show.", "These are the hard questions, with the answers we can stand behind."]} />
        </p>
        <ul className="mt-10 grid gap-4 lg:grid-cols-3 lg:gap-2.5 desk:mt-0 desk:block">
          {QUESTIONS.map(({ question, answer, slot, x }, i) => {
            const photo = i === 0;
            return (
              <li key={question} style={at(x, 6074, 446.7, 400.7)} className={cn("abs relative isolate flex min-h-[300px] flex-col p-6 desk:block desk:p-0", photo ? "text-white" : "border border-line")}>
                {photo && <Picture slot="p" className="absolute inset-0 -z-10" />}
                {photo && <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-black/60 to-transparent" />}
                <div className="flex items-center justify-between desk:contents">
                  <span aria-hidden className="abs flex gap-[6.3px]" style={inCard(23.3, 31)}>
                    {Array.from({ length: 6 }, (_, k) => <span key={k} className="size-[11px] bg-star" />)}
                  </span>
                  <span className={cn("text-count desk:absolute desk:top-[25px] desk:right-[23px]", photo ? "text-white" : "text-[#434343]")}>{i + 1} of 3</span>
                </div>
                {/* Question first for reading order; CSS puts the answer above it, as in the reference. */}
                <div className="order-2 mt-auto flex items-center gap-3 pt-10 desk:contents">
                  <Picture slot={slot} className="abs size-[55.3px] shrink-0" style={inCard(22.7, 322.7, 55.3, 55.3)} />
                  <div className="desk:contents">
                    <h3 className={cn("abs text-name desk:whitespace-nowrap", photo ? "text-white" : "text-[#0a0a0a]")} style={inCard(89.3, 323)}>{question}</h3>
                    {!photo && <p className="abs text-small text-[#434343]" style={inCard(89.3, 356)}>Hard question {i + 1}</p>}
                  </div>
                </div>
                <p
                  className={cn("abs", photo ? "order-3 pt-1 text-small text-[#e4e4e3] desk:p-0 desk:whitespace-nowrap" : "order-1 mt-6 text-body text-quote lg:text-[14.67px] desk:mt-0 desk:text-body")}
                  style={photo ? inCard(89.3, 356) : inCard(22.7, 80.5, 400)}
                >
                  {answer}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function NightCall() {
  const at = place(0, 6634);
  return (
    <section aria-labelledby="night-title" className="bg-white">
      <div className="canvas on-dark relative px-4 md:px-6 lg:px-8 desk:h-[606px] desk:p-0">
        <div className="relative isolate px-4 py-24 text-center text-white desk:static desk:isolate desk:p-0">
          <span className="abs night absolute inset-0 -z-10 block" style={at(40, 6674.7, 1360, 524.7)}><Picture slot="r" className="size-full" /></span>
          <Reveal className="abs" style={at(320, 6792.4, 800)}>
            <h2 id="night-title" className="text-[40px] leading-[1.1] md:text-[48px] lg:text-[52px] desk:text-h2">
              <Lines text={["Wipe the whole book.", "Then bring it back."]} />
            </h2>
          </Reveal>
          <p className="abs mx-auto mt-5 max-w-[421px] text-body text-on-night desk:mt-0 desk:max-w-none" style={at(420, 6959.5, 600)}>
            <Lines text={["Press ATTACK, then collect ten receipts we tested beforehand.", "Every name and amount is made up."]} />
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4 desk:contents">
            <span className="abs" style={at(557.3, 7041.3)}><ArrowLink to="/counter" variant="ghost" size="page" className="h-[41.3px]">Start Here</ArrowLink></span>
            <span className="abs" style={at(728, 7041.3)}><ArrowLink to="/books" variant="white" size="page" className="h-[41.3px]">Attack Books</ArrowLink></span>
          </div>
        </div>
      </div>
    </section>
  );
}

const COLUMNS = [
  { head: "PRODUCT", x: 821.3, links: [["Counter", "/counter"], ["Receipt", "/receipt"], ["Books", "/books"], ["Audit", "/audit"]] },
  { head: "LEARN", x: 1063, links: [["How it works", "/#how"], ["Test results", "/#results"], ["Hard questions", "/#questions"], ["Who it is for", "/#places"]] },
  { head: "NOTES", x: 1304, links: [["Simulated data"], ["No customers"], ["Works offline"], ["No server"], ["No AI"]] },
];

export function Footer() {
  const at = place(0, 7240);
  return (
    <footer className="bg-white">
      <div className="canvas px-4 pt-14 pb-6 md:px-6 lg:px-8 desk:h-[413px] desk:p-0">
        <div className="flex items-center gap-3 text-ink desk:contents">
          <span className="abs block" style={at(42, 7374, 146, 132)}><Mark className="h-[60px] w-[66px] md:h-[100px] md:w-[110px] desk:h-[132px] desk:w-[146px]" /></span>
          <span aria-hidden className="abs text-[56px] leading-none font-semilight tracking-[-0.065em] sm:text-[64px] md:text-[110px] desk:text-wordmark" style={at(224.7, 7374.5)}>DEADINK</span>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-3 desk:contents">
          {COLUMNS.map(({ head, x, links }) => (
            <div key={head} className="abs" style={at(x, 7369)}>
              <h2 className="text-caption font-semibold text-[#0a0a0a]">{head}</h2>
              <ul className="mt-[20px]">
                {links.map(([label, to]) => (
                  <li key={label} className="h-[30.1px] text-small whitespace-nowrap text-[#363839]">{to ? <Link to={to} className="hover:underline">{label}</Link> : label}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div aria-hidden className="abs mt-8 h-px bg-rule desk:mt-0" style={at(40, 7590, 1360, 1.3)} />
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-micro text-[#363839] max-desk:text-caption desk:contents">
          <p className="abs desk:text-micro" style={at(40, 7618)}>DeadInk, a hackathon project. All results are simulated.</p>
          <p className="desk:absolute desk:top-[378px] desk:right-[40px] desk:text-micro"><span aria-hidden className="mr-1.5 inline-block size-[7.3px] rounded-full bg-dot" />Works offline</p>
        </div>
      </div>
    </footer>
  );
}
