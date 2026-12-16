// CXO & Head of Customer Success vertical pitch (9:16): voiceover, one entry per beat.
//   text: what the burned-in captions show (clean spelling)
//   say:  what the voice is given (phonetic spellings and light pauses); defaults to text
// Same voice as Module 1: en-US-JennyNeural at -9%. Keep pauses to commas and full stops: long "..." pauses sound unnatural.

export const BEATS = [
  { id: "hook",
    text: "Paying for a customer success suite where 80% of features sit unused?",
    say: "Paying for a customer success suite, where 80 percent of features sit unused?" },
  { id: "launch",
    text: "PilotOpsAI is launching Retentia soon — a lean early warning system for CXO's and Heads of Customer Success.",
    say: "Pilot Ops A-I is launching Retentia soon. A lean early warning system for C X O's, and Heads of Customer Success." },
  { id: "promise",
    text: "It tells every leader and CSM which accounts are at risk, why, and what to do next.",
    say: "It tells every leader, and every C-S-M, which accounts are at risk, why, and what to do next." },
  { id: "glance",
    text: "Open it on your phone, and the whole portfolio fits in one glance: 7 accounts, an average health score of 64, and 3 renewals at risk in the next 90 days.",
    say: "Open it on your phone, and the whole portfolio fits in one glance: seven accounts, an average health score of sixty-four, and three renewals at risk in the next ninety days." },
  { id: "pipeline",
    text: "Scroll, and see exactly where that risk sits: by business unit, by renewal date, and by top warning sign." },
  { id: "explain",
    text: "Tap any account, and the score explains itself. Every point lost is tied to a plain rule, like a renewal inside 90 days with weak adoption.",
    say: "Tap any account, and the score explains itself. Every point lost is tied to a plain rule, like a renewal inside ninety days with weak adoption." },
  { id: "rules",
    text: "Your team builds those rules visually, with simple Boolean logic: \"IF\", \"AND\", \"OR\", on your own metrics. No consultants. No months of setup.",
    say: "Your team builds those rules visually, with simple Boolean logic, if, and, or, on your own metrics. No consultants. No months of setup." },
  { id: "data",
    text: "Data comes in from the spreadsheets you already keep. Every account is scored the moment it lands, and sorted by risk.",
    say: "Data comes in from the spreadsheets you already keep. Every account is scored the moment it lands, and sorted by risk." },
  { id: "digest",
    text: "Daily, weekly or monthly, the Digest and Action Report shows what turned red and which renewals are close, ready to export to Excel.",
    say: "Daily, weekly, or monthly, the Digest and Action Report shows what turned red, and which renewals are close, ready to export to Excel." },
  { id: "visibility",
    text: "And everyone sees exactly their part: leaders get the full roll-up, each CSM their own book.",
    say: "And everyone sees exactly their part: leaders get the full roll-up, each C-S-M, their own book." },
  { id: "outro",
    text: "Retentia, from PilotOpsAI. Early Warning System. Watch the demo walkthroughs at pilotopsai.co/products/retentia — or reach out to sales@pilotopsai.co.",
    say: "Retentia, from Pilot Ops A-I. Early Warning System. Watch the demo walkthroughs at pilot ops A-I dot co, slash products, slash Retentia. Or reach out to sales at pilot ops A-I dot co." },
];

/** Text actually sent to the voice. */
export const ttsText = (b) => b.say || b.text;

/** For caption timing: the first spoken word of a caption word, where it is spelled differently. */
const KEY = { "80%": "80", "7": "seven", "64": "sixty", "3": "three", "90": "ninety", "CXO's": "c" };
export const captionKey = (w) => {
  const core = w.replace(/^[("]+|[)".,:;?!]+$/g, "");
  return (KEY[core] ?? core).toLowerCase().replace(/[^a-z0-9]/g, "");
};
