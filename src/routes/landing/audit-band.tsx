import { Camera, Upload } from "lucide-react";
import { Link } from "react-router";
import { ArrowLink } from "@/components/arrow-button";
import { Lines, Mark } from "@/components/brand";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";
import { place } from "./place";

const MESSAGES = [
  { text: "Scan any receipt. It is checked against the office's books.", time: "9:00 AM", box: [726.7, 3912, 319.3, 70.7], mine: false },
  { text: "Here is mine. I paid in after Kamala.", time: "9:02 AM", box: [1072.7, 4033.3, 200.7, 70.7], mine: true },
  { text: "Entry 17 was changed. Original amount: ₹5,000.", time: "9:16 AM", box: [726.7, 4154.7, 319.3, 90], mine: false },
  { text: "The office's own screen looked normal.", time: "9:16 AM", box: [979.3, 4295.3, 294, 70.7], mine: true },
] as const;

export function AuditBand() {
  const at = place(0, 3631);
  const inPanel = place(701, 3791); // the panel's 1 px border shifts its contents
  return (
    <section aria-labelledby="audit-title" className="on-dark bg-royal text-white">
      <div className="canvas flex flex-col gap-10 py-14 lg:grid lg:grid-cols-[1fr_560px] lg:items-center lg:gap-6 lg:px-8 desk:block desk:h-[1066px] desk:p-0">
        <div className="px-4 text-center md:px-6 lg:px-0 desk:contents">
          <span className="abs mx-auto block w-[68.7px]" style={at(262.7, 3964)}><Mark className="h-[62px] w-[68.7px]" /></span>
          <Reveal className="abs mt-8 desk:mt-0" style={at(46.7, 4065.7, 500)}>
            <h2 id="audit-title" className="text-[40px] leading-[1.1] md:text-[48px] lg:text-[52px] desk:text-h2">
              <Lines text={["One Receipt", "Finds The Edit"]} />
            </h2>
          </Reveal>
          <p className="abs mx-auto mt-5 max-w-[343px] text-body text-on-royal desk:mt-0 desk:max-w-none" style={at(97, 4232.9, 400)}>
            <Lines text={["The auditor scans a receipt from anyone who", "paid in after Kamala, and sees what", "changed. Kamala is a made-up example."]} />
          </p>
          <span className="abs mt-7 inline-block desk:mt-0" style={at(202, 4338)}>
            <ArrowLink to="/audit" variant="white" size="page" className="min-w-[190px]">Open The Audit</ArrowLink>
          </span>
        </div>

        <div className="relative desk:static">
          <Picture slot="n" className="abs absolute inset-0 lg:static lg:aspect-[4/5]" style={at(600, 3666, 800, 996)} />
          <Reveal
            className="abs glass relative m-4 flex flex-col gap-6 p-5 md:mx-auto md:my-10 md:max-w-[520px] lg:absolute lg:inset-8 lg:m-0 desk:inset-auto desk:block desk:max-w-none desk:p-0"
            style={at(700, 3790, 600, 748)}
          >
            <div className="flex items-center gap-2 desk:contents">
              <span className="abs grid size-8 place-items-center bg-black/60" style={inPanel(726.7, 3816.7)}><Mark className="h-[14px] w-[15px]" /></span>
              <span className="desk:contents">
                <span className="abs block text-[12.67px] leading-[17px]" style={inPanel(766.7, 3816)}>Audit</span>
                <span className="abs block text-nano text-[#b0aca9]" style={inPanel(766.7, 3837)}>Made-up example</span>
              </span>
              <span className="abs ml-auto flex items-center justify-center gap-1.5 bg-white/10 px-3 py-2 text-micro desk:ml-0 desk:p-0" style={inPanel(1175.7, 3816.7, 97.6, 32.7)}>
                Works offline <span className="size-2 rounded-full bg-[#1fe03a]" />
              </span>
            </div>

            <ol className="flex flex-col gap-4 desk:contents">
              {MESSAGES.map(({ text, time, box: [x, y, w, h], mine }) => (
                <li key={text} className={cn("abs flex max-w-[320px] flex-col desk:block desk:max-w-none", mine && "items-end self-end")} style={inPanel(x, y, w, h)}>
                  <span className="flex items-center bg-[rgb(100_116_139/0.33)] p-4 text-small leading-[19.33px] text-[#d3d5da] desk:h-full desk:py-0">{text}</span>
                  <span className={cn("mt-[7px] block text-nano text-[#c5c5c5]", mine && "text-right")}>{time}</span>
                </li>
              ))}
            </ol>

            <Link to="/audit" className="abs mt-auto flex h-[54px] items-center gap-2 border border-white/26 bg-[rgb(15_13_14/0.6)] px-4 text-small desk:mt-0 desk:pr-[16px] desk:pl-[31px]" style={inPanel(726.7, 4457.3, 546.7, 54)}>
              <span className="mr-auto">Scan or load a receipt or copy</span>
              <span className="flex h-[21.3px] items-center gap-1 bg-[#1a1414] px-2 text-nano"><Camera strokeWidth={1.5} className="size-3" aria-hidden /> Camera</span>
              <span className="flex h-[21.3px] items-center gap-1 bg-[#1a1414] px-2 text-nano"><Upload strokeWidth={1.5} className="size-3" aria-hidden /> Load</span>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
