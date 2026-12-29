import { Link } from "react-router";
import { ArrowLink } from "@/components/arrow-button";
import { ArrowIcon, Lines } from "@/components/brand";
import { HeroSky } from "@/components/hero-sky";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { SiteNav } from "@/components/site-nav";
import { place } from "./place";

const at = place(0, 0);

const BULLETS = [
  { text: "Find the edit", dot: at(93.3, 145), label: at(127, 142.7) },
  { text: "Restore the entry", dot: at(40, 330), label: at(73.6, 328) },
  { text: "Refuse the forgery", dot: at(90.7, 515.6), label: at(124, 513) },
];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <HeroSky />
      <div className="desk:absolute desk:inset-x-0 desk:top-0 desk:z-20"><SiteNav /></div>

      <div className="canvas flex min-h-[708px] flex-col px-4 pb-8 md:min-h-[748px] md:px-6 lg:px-8 desk:block desk:h-[1040px] desk:p-0">
        <Picture
          slot="a" eager
          className="abs absolute top-[210px] left-1/2 aspect-[65/91] w-[96%] max-w-[500px] -translate-x-[56%] md:top-[90px] md:w-[70%] lg:left-[8%] lg:w-[488px] lg:translate-x-0 desk:max-w-none"
          style={at(120, 130, 650, 910)}
        />

        <ul className="hidden text-white desk:block">
          <li aria-hidden="true">
            <svg className="absolute top-0 left-0 h-[680px] w-[140px]" fill="none">
              <path d="M95 165A349.9 349.9 0 0 0 92 512" stroke="#fff" strokeOpacity=".5" strokeDasharray="5.3 2.7" />
            </svg>
          </li>
          {BULLETS.map(({ text, dot, label }) => (
            <li key={text}>
              <span aria-hidden className="abs grid size-[17.3px] place-items-center rounded-full border border-white" style={dot}>
                <span className="size-[12px] rounded-full bg-white/95 shadow-[0_0_3px_#fff]" />
              </span>
              <span className="abs text-bullet whitespace-nowrap" style={label}>{text}</span>
            </li>
          ))}
        </ul>

        <Reveal className="abs relative z-10 mt-4 lg:ml-auto lg:w-[420px] desk:m-0" style={at(824.7, 203.1, 420, 136)}>
          <p className="text-[28px] leading-[1.1] text-white md:text-[32px] desk:text-subhead">
            <Lines text={["Every Receipt Carries", "A Piece Of Everyone", "Else's Record"]} />
          </p>
        </Reveal>
        <Reveal wait={60} className="abs relative z-10 mt-5 lg:ml-auto lg:w-[420px] desk:m-0" style={at(826.7, 371.3)}>
          <span className="on-dark"><ArrowLink to="/audit" variant="white" size="page" className="font-semibold">Run An Audit</ArrowLink></span>
        </Reveal>

        <div className="relative z-10 mt-auto pt-[290px] md:pt-[330px] lg:pt-[260px] desk:static desk:p-0">
          <h1 aria-label="Delete one here. It comes back." className="text-white">
            <span aria-hidden="true">
              <span className="abs block text-[48px] leading-none tracking-[-0.02em] whitespace-nowrap sm:text-[56px] md:mr-[0.22em] md:inline md:text-[72px] lg:text-[98px] desk:block desk:text-hero-1" style={at(40, 592.4)}>DELETE ONE</span>{" "}
              <span className="abs block text-[48px] leading-none tracking-[-0.02em] sm:text-[56px] md:inline md:text-[72px] lg:text-[98px] desk:block desk:text-hero-1" style={at(1084, 592.4)}>HERE</span>
              <span className="abs mt-1 block text-right text-[42px] leading-none font-semilight tracking-[-0.024em] whitespace-nowrap sm:text-[50px] md:text-[85px] lg:text-[115px] desk:mt-0 desk:w-[1100px] desk:text-hero-2" style={at(294, 749.8)}>IT COMES BACK</span>
            </span>
          </h1>
          <a
            href="#how" aria-label="How it works"
            className="on-dark abs group/card relative mt-4 block h-24 w-full md:w-1/2 lg:w-[360px] desk:mt-0"
            style={at(790, 620.7, 286, 99.3)}
          >
            <Picture slot="b" eager className="size-full" />
            <span className="absolute right-4 bottom-4 grid size-[32.7px] place-items-center bg-white text-ink desk:right-[16px] desk:bottom-[33.3px]">
              <ArrowIcon external className="size-[22px]" />
            </span>
          </a>
        </div>

        <p className="abs relative z-10 mt-6 text-body leading-[21.33px] text-ink desk:mt-0" style={at(40, 844.9)}>
          <Lines text={["Delete one deposit and", "a stranger's receipt", "brings it back."]} />
        </p>
        <Link to="/#results" className="abs relative z-10 mt-4 flex items-center gap-3 desk:mt-0 desk:gap-0" style={at(40, 939, 260, 42)}>
          <span aria-hidden className="flex">
            {["c1", "c2", "c3"].map((slot, i) => (
              <Picture key={slot} slot={slot} eager className="size-[37.3px] rounded-full border border-white" style={{ marginLeft: i ? "-12px" : 0 }} />
            ))}
          </span>
          <span className="block desk:ml-2">
            <span className="block text-ui leading-[21.33px] text-ink">600 of 600</span>
            <span className="block text-small text-[#57585a] contrast-more:text-ink">Edits found, simulated</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
