import { AuditBand } from "./audit-band";
import { Footer, NightCall, Questions } from "./closing";
import { Hero } from "./hero";
import { pointAt, Results } from "./results";
import { Cards, Places, Portrait, ToolsHeading } from "./story";

const thirty = pointAt(30);
const rebuildText = [
  `Everything wiped? With 30% of receipts,`,
  `simulated tests brought back about ${Math.round(thirty.mean)}%`,
  `on average, ${thirty.worst}% in the worst run.`,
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
