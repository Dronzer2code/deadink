import { ClipboardList, Coins, Landmark, ReceiptText, SearchCheck, Tent, Undo2, Wallet, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { ArrowLink } from "@/components/arrow-button";
import { ArrowIcon, Lines } from "@/components/brand";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";
import { place } from "./place";

const PLACES: { label: string; icon: LucideIcon; x: number }[] = [
  { label: "Credit societies", icon: Landmark, x: 40 },
  { label: "Relief registers", icon: Tent, x: 329.3 },
  { label: "Admission desks", icon: ClipboardList, x: 619 },
  { label: "Chit funds", icon: Coins, x: 909 },
  { label: "Auditors", icon: SearchCheck, x: 1200 },
];

export function Places() {
  const at = place(0, 1040);
  return (
    <section id="places" aria-label="Who DeadInk is meant for" className="bg-paper">
      <div className="canvas px-4 py-8 md:px-6 lg:px-8 desk:h-[182px] desk:p-0">
        <p className="abs mb-4 text-small text-statement-2 desk:m-0" style={at(40, 1072)}>
          Meant for places like these. None of them is a customer.
        </p>
        <ul className="grid gap-3 md:grid-cols-3 lg:grid-cols-5 desk:block">
          {PLACES.map(({ label, icon: Icon, x }, i) => (
            <li
              key={label} style={at(x, 1106, 200, 56)}
              className={cn("abs flex h-14 items-center gap-4 p-2 lg:gap-2 desk:gap-4", i % 2 ? "border border-tile-line p-[7px]" : "bg-tile")}
            >
              <span className="grid size-10 shrink-0 place-items-center bg-icon text-white"><Icon strokeWidth={1.5} className="size-5" aria-hidden /></span>
              <span className="text-bullet text-ink lg:text-[16px] desk:text-bullet">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STATS: { title: string; value: string; note: string; icon: LucideIcon; x: number; y: number; narrow: string }[] = [
  { title: "Weekly saving", value: "₹500", note: "Kamala, made up", icon: Wallet, x: 88.7, y: 1412.7, narrow: "top-[29%] left-[5%]" },
  { title: "Entry", value: "17", note: "Changed in the books", icon: ReceiptText, x: 370.7, y: 1395.3, narrow: "top-[26%] right-[5%]" },
  { title: "Original", value: "₹5,000", note: "Back from 1 receipt", icon: Undo2, x: 250, y: 1608.7, narrow: "top-[67%] left-1/2 -translate-x-1/2" },
];

export function Portrait() {
  const at = place(0, 1222);
  return (
    <section aria-label="Why it matters" className="bg-paper">
      <div className="canvas grid gap-10 px-4 pt-2 pb-14 md:px-6 lg:grid-cols-[440px_1fr] lg:items-center lg:px-8 desk:block desk:h-[650px] desk:p-0">
        <div>
          <div className="abs relative aspect-square max-w-[526px] overflow-hidden" style={at(40, 1262, 526, 513.3)}>
            <Picture slot="d" alt="Illustration of Kamala, a made-up example" className="size-full" />
            {STATS.map(({ title, value, note, icon: Icon, x, y, narrow }) => (
              <div
                key={title} style={place(40, 1262)(x, y, 110.7, 86.7)}
                className={cn(
                  "abs absolute h-[86.7px] w-[118px] bg-black/31 p-2 text-white backdrop-blur-[8px] desk:right-auto desk:translate-x-0",
                  narrow,
                )}
              >
                <span className="flex items-center gap-[9px]">
                  <span className="grid size-[22px] shrink-0 place-items-center bg-icon"><Icon strokeWidth={1.5} className="size-3" aria-hidden /></span>
                  <span className="text-micro whitespace-nowrap">{title}</span>
                </span>
                <span className="mt-1 block text-name">{value}</span>
                <span className="block text-nano whitespace-nowrap">{note}</span>
              </div>
            ))}
          </div>
          <p className="abs mt-2 text-small text-statement-2 desk:mt-0" style={at(40, 1787)}>
            Kamala is a made-up example. The picture is a model.
          </p>
        </div>

        <div className="desk:contents">
          <div className="flex gap-2 desk:contents">
            <Picture slot="e" className="abs h-[81px] flex-1 lg:max-w-[184px]" style={at(753.3, 1392, 184, 81.3)} />
            <Picture slot="f" className="abs h-[81px] flex-1 lg:max-w-[184px]" style={at(945.3, 1392, 184, 81.3)} />
          </div>
          <Reveal className="abs mt-3 desk:mt-0" style={at(754, 1486.7, 600)}>
            <h2 className="text-[32px] leading-[1.1] text-ink md:text-[36px] desk:text-statement">
              <Lines text={["It Was Her Word Against"]} />
              <span className="desk:block desk:whitespace-nowrap">The Books. <span className="text-statement-2">Until </span></span>
              <span className="text-statement-2 desk:block desk:whitespace-nowrap">A Stranger's Receipt</span>
            </h2>
          </Reveal>
          <span className="abs mt-6 block w-full md:w-auto desk:mt-0" style={at(1145.3, 1553.3)}>
            <ArrowLink to="/counter" variant="ink" size="page" className="w-full shadow-ink-button md:w-auto">Try It Now</ArrowLink>
          </span>
        </div>
      </div>
    </section>
  );
}

export function ToolsHeading() {
  const at = place(0, 1872);
  return (
    <section id="how" aria-labelledby="how-title" className="bg-white">
      <div className="canvas px-4 pt-16 pb-10 text-center md:px-6 desk:h-[415px] desk:p-0">
        <Reveal className="abs" style={at(320, 1971.9, 800)}>
          <h2 id="how-title" className="text-[40px] leading-[1.1] text-heading md:text-[48px] lg:text-[52px] desk:text-h2">
            <Lines text={["Standard Maths", "For Honest Books"]} />
          </h2>
        </Reveal>
        <p className="abs mx-auto mt-5 max-w-[563px] text-body text-muted-2 desk:mt-0 desk:max-w-none" style={at(370, 2139.5, 700)}>
          <Lines
            text={[
              "Each receipt holds six blocks, blended from the locked records before it. It is the",
              "same family of maths that lets a scratched CD keep playing.",
            ]}
          />
        </p>
      </div>
    </section>
  );
}

type Card = {
  title: string; text: string[]; to: string; box: [number, number]; look: "royal" | "stone" | "photo";
  heading: [number, number]; body: [number, number]; tab: [number, number];
  pictures: { slot: string; box: [number, number, number, number]; narrow: string }[];
  /** Phone order: picture above the words, or below them. */
  wordsFirst?: boolean; leading?: string;
};

const CARDS: Card[] = [
  {
    title: "Your Receipt", to: "/counter", look: "royal", box: [40, 2286.7], heading: [139, 2372.9], body: [138.7, 2766.6], tab: [414, 2306.7],
    text: ["It shows your own payment.", "On paper it holds six blocks.", "A phone keeps the locked book."], leading: "desk:leading-[22.67px]",
    pictures: [{ slot: "g", box: [138.7, 2436.7, 243.3, 313.7], narrow: "h-[270px] w-[210px]" }],
  },
  {
    title: "Blended Blocks", to: "/receipt", look: "photo", box: [499, 2286.7], heading: [499, 2736], body: [499, 2785], tab: [873, 2848.7],
    text: ["Each block blends the locked", "records before yours. It does not", "show anyone else's details."],
    pictures: [{ slot: "h", box: [499, 2286.7, 442, 614], narrow: "absolute inset-0" }],
  },
  {
    title: "One Scan", to: "/audit", look: "royal", box: [958, 2286.7], heading: [998, 2651.6], body: [998, 2700.9], tab: [1332, 2848.7],
    text: ["Put the office's records into the", "equations on one receipt. If they don't", "balance, something was changed."],
    pictures: [{ slot: "i", box: [1116.7, 2326.7, 243.3, 313.7], narrow: "ml-auto h-[270px] w-[210px]" }],
  },
  {
    title: "Which Entry", to: "/audit", look: "stone", box: [40, 2917.3], heading: [80, 3256.7], body: [80, 3305.2], tab: [414, 3479.3],
    text: ["It shows which entry changed and what", "it used to say. A fingerprint alone", "cannot give the entry back."], leading: "desk:leading-[20.67px]",
    pictures: [
      { slot: "j", box: [80, 2960.7, 194, 255.7], narrow: "h-[220px] flex-1" },
      { slot: "k", box: [288, 2960.7, 194, 255.7], narrow: "-mr-6 h-[220px] flex-1" },
    ],
  },
  {
    title: "Full Rebuild", to: "/books", look: "royal", box: [499, 2917.3], heading: [539, 3219], body: [539, 3271.5], tab: [873, 3479.3],
    text: [],
    pictures: [{ slot: "l", box: [539, 2957, 362, 221.3], narrow: "h-[221px] w-full" }],
  },
  {
    title: "Forgery Refused", to: "/audit", look: "stone", box: [958, 2917.3], heading: [998, 2957], body: [998, 3006], tab: [1332, 2937.3], wordsFirst: true,
    text: ["A garbled false receipt, among", "three, was never accepted in 300", "simulated tests."],
    pictures: [{ slot: "m", box: [958, 3270, 442, 221.3], narrow: "-mx-6 h-[221px]" }],
  },
];

const LOOKS = {
  royal: { card: "bg-royal on-dark", title: "text-white", text: "text-on-royal" },
  stone: { card: "bg-stone", title: "text-heading", text: "text-copy" },
  photo: { card: "on-dark", title: "text-white desk:w-[442px] desk:text-center", text: "text-white desk:w-[442px] desk:text-center" },
};

export function Cards({ rebuildText }: { rebuildText: string[] }) {
  return (
    <section aria-label="How it works, step by step" className="bg-white">
      <ul className="canvas grid gap-4 px-4 pb-14 md:grid-cols-2 md:px-6 lg:grid-cols-3 lg:px-8 desk:block desk:h-[1344px] desk:p-0">
        {CARDS.map(({ title, text, to, box, look, heading, body, tab, pictures, wordsFirst, leading }) => {
          const at = place(...box);
          const words = LOOKS[look];
          const lines = text.length ? text : rebuildText;
          return (
            <li key={title} style={place(0, 2287)(...box, 442, 614)} className={cn("abs group/card relative isolate flex min-h-[520px] flex-col overflow-hidden p-6 desk:block desk:min-h-0 desk:p-0", words.card)}>
              <div className={cn("flex gap-3 desk:contents", wordsFirst ? "order-last mt-auto block" : look === "photo" ? "" : "mt-10")}>
                {pictures.map(({ slot, box: area, narrow }) => (
                  <Picture key={slot} slot={slot} className={cn("abs desk:m-0", narrow, look === "photo" && "-z-10")} style={at(...area)} />
                ))}
              </div>
              {look === "photo" && (
                <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-linear-to-t from-[#024380] from-20% to-transparent" />
              )}
              <h3 className={cn("abs text-card desk:m-0 desk:whitespace-nowrap", !wordsFirst && "mt-auto pt-6 desk:pt-0", words.title)} style={at(...heading)}>{title}</h3>
              <p className={cn("abs mt-3 mb-12 text-body desk:m-0", leading, words.text)} style={at(...body)}><Lines text={lines} /></p>
              <Link
                to={to} aria-label={`${title}: open ${to.slice(1)}`} style={at(...tab, 48, 32)}
                className={cn(
                  "abs group absolute right-5 grid h-8 w-12 place-items-center bg-ink text-white before:absolute before:-inset-2 desk:right-auto desk:bottom-auto",
                  wordsFirst || title === "Your Receipt" ? "top-5" : "bottom-5",
                )}
              >
                <ArrowIcon className="transition-transform duration-[160ms] group-hover:translate-x-[3px] motion-reduce:transform-none" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
