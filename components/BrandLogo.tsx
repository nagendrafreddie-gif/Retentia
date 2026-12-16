// Retentia brand mark: white geometric "R" with an ECG pulse running out of its leg, on #4F46E5.
// Vector redraw of public/R.png (2000 x 2000 px source; coordinates below are in that pixel space).
// The pulse's top peak sits on the R's cap height (y 755) and both troughs sit on its baseline (y 1414).
// The viewBox crops the source's wide margins and centres the mark, so it stays legible at 32 px.
// Keep app/icon.svg and public/brand-logo.svg in step with these paths.

export const BRAND_COLOR = "#4F46E5";
export const BRAND_VIEWBOX = { x: 315, y: 335, size: 1500 };

/** The "R": outer outline plus the bowl's counter (drawn with evenodd). */
export const BRAND_R_PATH =
  "M500 755H680C850 755 917 830 917 940C917 1035 865 1095 785 1122L963 1414H875L714 1139H576V1414H500Z" +
  "M576 821V1075H690C790 1075 840 1030 840 948C840 865 790 821 690 821Z";

/** The tapered ECG pulse: one filled outline, thin at both ends, emerging from the R's leg. */
export const BRAND_PULSE_PATH =
  "M730 1184L960 1144L1049 991L1093 1213L1174 755L1257 1240L1290 1145L1630 1184" +
  "H1318L1244 1414L1173 980L1096 1414L1027 1105L982 1184Z";

type BrandLogoProps = {
  /** Rendered width and height in px. Default 32. */
  size?: number;
  /** Corner radius in px at the rendered size. Default: 6 px at 32 px (Tailwind rounded-md), scaled. */
  radius?: number;
  className?: string;
  /** Accessible name. Pass "" when a visible brand name sits right next to the logo. */
  title?: string;
};

export function BrandLogo({ size = 32, radius, className, title = "Retentia" }: BrandLogoProps) {
  const { x, y, size: vb } = BRAND_VIEWBOX;
  const r = ((radius ?? size * 0.1875) / size) * vb;
  const decorative = title === "";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${x} ${y} ${vb} ${vb}`}
      width={size}
      height={size}
      className={["shrink-0", className].filter(Boolean).join(" ")}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      shapeRendering="geometricPrecision"
    >
      <rect x={x} y={y} width={vb} height={vb} rx={r} fill={BRAND_COLOR} />
      <path d={BRAND_R_PATH} fill="#fff" fillRule="evenodd" />
      <path d={BRAND_PULSE_PATH} fill="#fff" />
    </svg>
  );
}

export default BrandLogo;
