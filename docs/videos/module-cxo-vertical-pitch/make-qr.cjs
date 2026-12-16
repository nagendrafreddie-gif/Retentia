// QR code for the closing card: https://pilotopsai.co/products/retentia, dark slate on white, error correction M.
// Needs the `qrcode` npm package somewhere outside the app (it is not a Retentia dependency):
//   node make-qr.cjs <folder containing node_modules/qrcode>
const path = require("path");
const QR = require(path.join(process.argv[2] || ".", "node_modules", "qrcode"));
const out = path.join(__dirname, "assets", "qr-pilotopsai-retentia.png");
QR.toFile(out, "https://pilotopsai.co/products/retentia", {
  errorCorrectionLevel: "M", margin: 2, width: 720, color: { dark: "#0F172A", light: "#FFFFFF" },
}).then(() => console.log("QR written:", out));
