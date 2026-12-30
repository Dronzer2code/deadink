import { Lines } from "@/components/brand";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import recovery from "@/data/recovery.json";
import { cn } from "@/lib/utils";
import { place } from "./place";

const points = recovery.points;
const pointAt = (share: number) => points.find((point) => point.share === share)!;

const TESTS = [
  { label: "1 edited", runs: 600 }, { label: "5 gone", runs: 150 }, { label: "20 gone", runs: 150 },
  { label: "Untouched", runs: 600 }, { label: "Forged", runs: 300 },
];
const TILES = [
  { label: "1 entry secretly edited among 400", value: "600 of 600", note: "Found and restored from 1 receipt", colour: "text-royal", x: 135.3 },
  { label: "5 entries deleted", value: "150 of 150", note: "All restored from 1 receipt", colour: "text-stat-sky", x: 431.3 },
  { label: "20 entries deleted", value: "150 of 150", note: "All restored from 4 receipts", colour: "text-stat-blue", x: 727 },
  { label: "Garbled false receipt, valid signature", value: "300 of 300", note: "Not accepted, one false among 3 receipts", colour: "text-stat-green", x: 1022.7 },
];

/** A smooth curve that never overshoots its points (monotone cubic). */
function curve(values: number[]): string {
  const xs = values.map((_, i) => (i * 100) / (values.length - 1));
  const ys = values.map((value) => 100 - value);
  const slopes = ys.slice(1).map((y, i) => (y - ys[i]) / (xs[i + 1] - xs[i]));
  const tangents = ys.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i];
    const after = slopes[i] ?? slopes[i - 1];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return ys.slice(1).reduce((path, y, i) => {
    const step = (xs[i + 1] - xs[i]) / 3;
    return `${path}C${xs[i] + step} ${ys[i] + tangents[i] * step} ${xs[i + 1] - step} ${y - tangents[i + 1] * step} ${xs[i + 1]} ${y}`;
  }, `M0 ${ys[0]}`);
}

function RebuildChart() {
  const typical = curve(points.map((point) => point.mean));
  const worst = curve(points.map((point) => point.worst));
  const line = { fill: "none", strokeWidth: 2.4, vectorEffect: "non-scaling-stroke" as const };
  return (
    <div className="absolute top-[96.7px] right-[31.6px] left-[62.7px] h-[168.8px]">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="size-full overflow-visible">
        <defs>
          <linearGradient id="under" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#557df3" stopOpacity=".1" /><stop offset="1" stopColor="#557df3" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 25, 50, 75, 100].map((y) => <path key={y} d={`M0 ${y}H100`} stroke="#f0f0f5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />)}
        {points.map((_, i) => <path key={i} d={`M${(i * 100) / 6} 0V100`} stroke="#f0f0f5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />)}
        <path d={`${typical}V100H0Z`} fill="url(#under)" />
        <path d={`${worst}V100H0Z`} fill="url(#under)" />
        <path d={typical} stroke="#90b8ff" {...line} />
        <path d={worst} stroke="#557df3" {...line} />
      </svg>
      {[100, 75, 50, 25, 0].map((value) => (
        <span key={value} aria-hidden className="absolute right-full mr-[18px] -translate-y-1/2 text-micro text-[#565656]" style={{ top: `${100 - value}%` }}>{value}</span>
      ))}
      {points.map(({ share }, i) => (
        <span key={share} aria-hidden className="absolute top-full mt-3 -translate-x-1/2 text-micro text-[#565656]" style={{ left: `${(i * 100) / 6}%` }}>{share}%</span>
      ))}
      <div className="sr-only"><table>
        <caption>Simulated: share of a wiped 400-entry register restored</caption>
        <thead><tr><th>Receipts collected</th><th>Average</th><th>Worst run</th><th>Runs</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.share}><td>{p.share}%</td><td>{p.mean}%</td><td>{p.worst}%</td><td>{p.runs}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

export function Results() {
  const at = place(0, 4697);
  const white = "abs relative bg-white";
  return (
    <section id="results" aria-labelledby="results-title" className="bg-white">
      <div className="canvas relative desk:h-[993px]">
        <Picture slot="o" className="abs absolute inset-0" style={at(40, 4736.7, 1360, 912.7)} />
        <div className="relative grid gap-[15px] px-4 py-12 md:grid-cols-2 md:px-6 lg:grid-cols-4 lg:px-8 desk:static desk:block desk:p-0">
          <Reveal className="abs md:col-span-2" style={at(136, 4827.1)}>
            <h2 id="results-title" className="text-[40px] leading-[1.1] text-white md:text-[48px] lg:text-[52px] desk:text-h2">
              <Lines text={["What Happened In", "Simulated Tests"]} />
            </h2>
          </Reveal>
          <p className="abs mb-4 text-body text-white md:col-span-2 lg:max-w-[318px] lg:justify-self-end desk:m-0 desk:max-w-none" style={at(978, 4827.4)}>
            <Lines text={["Every figure here is simulated, using", "made-up records of realistic size.", "No customer has used DeadInk yet."]} />
          </p>

          <Reveal rise={false} className={cn(white, "h-[398.7px] md:col-span-2 lg:col-span-4")} style={at(135.3, 5040, 773.3, 398.7)}>
            <h3 className="absolute top-[27px] left-[26.7px] text-ui leading-5 text-ink">Rebuild After A Full Wipe</h3>
            <p className="absolute top-[54px] left-[26.7px] max-w-[60%] text-caption text-muted">
              <span className="hidden md:inline">Share of the register restored, by share of paper receipts collected</span>
              <span className="md:hidden">% restored, by % of paper receipts</span>
            </p>
            <span className="absolute top-[26.7px] right-[26.7px] grid h-6 w-[100px] place-items-center rounded-[6px] bg-pill text-micro font-semibold text-success">Simulated</span>
            <RebuildChart />
            <p className="absolute top-[345px] left-[26.7px] flex gap-5 text-micro text-ink">
              <span className="flex items-center gap-2"><span aria-hidden className="h-[2.7px] w-3 bg-chart-1" />Average</span>
              <span className="flex items-center gap-2 text-muted"><span aria-hidden className="h-[2.7px] w-3 bg-chart-2" />Worst run</span>
            </p>
          </Reveal>

          <Reveal rise={false} className={cn(white, "h-[173.3px] lg:col-span-2")} style={at(924, 5040, 380, 173.3)}>
            <h3 className="absolute top-[24.4px] left-[22.7px] text-small text-ink">Paper Receipts Needed After A Full Wipe</h3>
            <p className="absolute top-[49px] left-[22.7px] text-micro text-muted">Simulated. Below 30%, don't promise recovery</p>
            <p className="absolute top-[66px] left-[22.7px] text-[40px] leading-[52px] text-royal">30%</p>
            <p className="absolute top-[86px] right-[24px] text-micro text-muted">20% rebuilt only {pointAt(20).worst}% in one run</p>
            <div aria-hidden className="absolute top-[124px] right-[22.6px] left-[22.7px] h-[7.3px] bg-[#e5e5e5]"><div className="grow-x h-full w-[30%] bg-royal" /></div>
            <p aria-hidden className="absolute top-[139px] right-[22.6px] left-[22.7px] flex justify-between text-nano text-muted"><span>0%</span><span>100%</span></p>
          </Reveal>

          <Reveal rise={false} className={cn(white, "h-[209.7px] lg:col-span-2")} style={at(924, 5229.3, 380, 209.7)}>
            <h3 className="absolute top-[23.7px] left-[22.7px] text-small text-ink">Simulated Tests Run</h3>
            <p className="absolute top-[48.7px] left-[22.7px] text-micro text-muted">None gave a wrong answer</p>
            <ul className="absolute top-[69px] right-[22.6px] left-[22.7px] flex gap-[5.3px]">
              {TESTS.map(({ label, runs }, i) => (
                <li key={label} className="flex flex-1 flex-col items-center">
                  <span className="flex h-[84.4px] w-full flex-col justify-end text-center text-nano text-muted">
                    <span className="order-1">{runs}</span>
                    <span aria-hidden className={cn("grow-y order-2 mt-0.5 block w-full", i === 0 ? "bg-royal" : "bg-bar")} style={{ height: (runs / 600) * 70.7 }} />
                  </span>
                  <span className="mt-[18px] text-micro whitespace-nowrap text-muted">{label}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          {TILES.map(({ label, value, note, colour, x }) => (
            <div key={label} className={cn(white, "h-[104.7px] px-[19.4px] pt-[20px]")} style={at(x, 5454.7, 281.3, 104.7)}>
              <p className="text-micro text-muted">{label}</p>
              <p className={cn("mt-1 text-card", colour)}>{value}</p>
              <p className="mt-0.5 text-nano text-muted-2">{note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
