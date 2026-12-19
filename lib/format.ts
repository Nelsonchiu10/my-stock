const price = new Intl.NumberFormat("zh-TW", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const integer = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 0 });

export const formatPrice = (n: number | null) =>
  n === null ? "—" : price.format(n);

export const formatSigned = (n: number | null) =>
  n === null ? "—" : `${n > 0 ? "+" : ""}${price.format(n)}`;

/** 股 -> 張 */
export const formatLots = (shares: number) => integer.format(shares / 1000);

/** 台股慣例：紅漲綠跌 */
export function changeColor(n: number | null) {
  if (n === null || n === 0) return "text-muted";
  return n > 0 ? "text-up" : "text-down";
}

export const formatInteger = (n: number) => integer.format(n);

export const formatSignedInteger = (n: number) =>
  `${Math.round(n) > 0 ? "+" : ""}${integer.format(Math.round(n) || 0)}`;
