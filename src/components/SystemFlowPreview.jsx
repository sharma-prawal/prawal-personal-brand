// Inlined (?raw) rather than loaded with <img>, so the diagrams take their
// colours from the --diagram-* tokens and follow the light/dark theme.
import bankingPayments from "../assets/banking-payments-flow.svg?raw";
import dataRefinery from "../assets/data-refinery-flow.svg?raw";

const diagrams = {
  "data-refinery": {
    svg: dataRefinery,
    alt: "Data Refinery ingests feeds from Facebook, Google, and other sources, cleans and enriches the data, and delivers it to storage and business intelligence tools."
  },
  "banking-payments": {
    svg: bankingPayments,
    alt: "The ACH lifecycle starts with enrollment and identity checks, then moves through payment, fraud scoring, and settlement and returns."
  }
};

export default function SystemFlowPreview({ diagram }) {
  const { svg, alt } = diagrams[diagram];
  return (
    <div className="system-flow-preview">
      <span className="system-flow-preview__figure" role="img" aria-label={alt} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}
