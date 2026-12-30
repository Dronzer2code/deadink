import { AuditBand } from "./audit-band";
import { Footer, NightCall, Questions } from "./closing";
import { Hero } from "./hero";
import { Results } from "./results";
import { Cards, Places, Portrait, ToolsHeading } from "./story";

const rebuildText = [
  "Everything wiped? One saved phone copy",
  "brings back every entry up to its time.",
  "With paper alone, below 30% is risky.",
];

export default function Landing() {
  return (
    <div className="landing-matte">
      <div className="landing-page bg-white">
        <Hero />
        <main id="content" tabIndex={-1}>
          <Places />
          <Portrait />
          <ToolsHeading />
          <Cards rebuildText={rebuildText} />
          <AuditBand />
          <Results />
          <Questions />
          <NightCall />
        </main>
        <Footer />
      </div>
    </div>
  );
}
