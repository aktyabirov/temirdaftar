export function formatSom(amount: number): string {
  const rounded = Math.round(amount);
  const withSpaces = rounded.toLocaleString("en-US").replaceAll(",", " ");
  return `${withSpaces} so'm`;
}
