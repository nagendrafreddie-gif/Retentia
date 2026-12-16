// Module 0 · Executive Introduction: voiceover script, one entry per infographic scene.
// Source: docs/Retentia_ Lean Customer Success Early Warning.pptx (3 slides). Every claim and number
// below comes from that deck; nothing is added. Each beat is voiced as its own clip and the scene's
// animations are timed to the moment that beat (or a phrase inside it) is spoken.

export const MODULE = { number: 0, title: "Executive Introduction" };

export const SCENES = [
  {
    id: "scene-1",
    eyebrow: "The Enterprise CS ROI Trap",
    title: "Paying Enterprise Prices for Unused Bloat",
    beats: {
      a: "Many teams pay enterprise prices for customer success software they barely use. Pendo found that eighty percent of features are rarely or never used.",
      b: "Just twelve percent of features drive eighty percent of daily usage.",
      c: "So heavy suites burn budget, before they ever prove a return.",
    },
  },
  {
    id: "scene-2",
    eyebrow: "Introducing Retentia",
    title: "Lean Architecture Built on Three Pillars",
    card: "Introducing Retentia",
    beats: {
      b: "Retentia rests on three pillars. Early warning: transparent rules flag silent account decay.",
      c: "Risk mitigation: actionable alerts put at-risk accounts first, before they escalate.",
      d: "And churn mitigation: proactive steps protect renewals, without heavy admin.",
    },
  },
  {
    id: "scene-3",
    eyebrow: "Executive Outcomes",
    title: "Reclaim Leadership Focus, Time, and Budget",
    card: "Executive Outcomes",
    beats: {
      a: "On day one, a spreadsheet launch, with no integrations, saves months of setup.",
      b: "Health deductions are one hundred percent explainable, which builds trust.",
      c: "And it all runs at a fraction of enterprise suite spend and admin.",
      d: "So your leaders can step out of firefighting, and focus on growth.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only. */
export const ttsText = (s) => s.replace(/\bAcme\b/g, "Ack-mee");
