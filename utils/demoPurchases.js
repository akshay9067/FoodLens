import { indianProducts, forPortion, highSugarWarning } from "./nutrition";
import { inr } from "./money";

// Prices are illustrative. Each pair represents the same pack bought twice.
const samples = [
  { barcode: "8901764032271", previous: 45, price: 40, daysAgo: 0 },
  { barcode: "8901719134852", previous: 10, price: 10, daysAgo: 1 },
  { barcode: "8901058020748", previous: 336, price: 320, daysAgo: 3 },
  { barcode: "8901262010016", previous: 60, price: 63, daysAgo: 5 },
];

export function demoPurchases(now = Date.now()) {
  return samples.flatMap(({ barcode, previous, price, daysAgo }) => {
    const product = indianProducts.find(item => item.barcode === barcode);
    return [price, previous].map((paid, index) => ({
      id: barcode + "-" + index,
      product,
      amount: product.serving,
      nutrients: forPortion(product, product.serving),
      product_name: product.productName,
      category: product.category,
      currency: "INR",
      price: paid,
      scanned_at: new Date(now - (daysAgo + 14 * index) * 86400000).toISOString(),
    }));
  }).sort((a, b) => b.scanned_at.localeCompare(a.scanned_at));
}

export function demoAnalysis(product) {
  const { price, previous } = samples.find(item => item.barcode === product.barcode);
  const portion = forPortion(product, product.serving);
  const warning = highSugarWarning(product, product.serving);
  const format = value => Number(value.toFixed(2));
  const facts = [
    format(portion["Energy (kcal)"]) + " kcal",
    format(portion["Added sugars (g)"]) + " g added sugar",
    format(portion["Sodium (mg)"]) + " mg sodium",
  ];
  const difference = price - previous;
  return {
    health: facts.join(" · "),
    warning: warning ? "High sugar — " + format(warning.grams) + " g per " + warning.size + " " + product.unit : null,
    price: "Latest " + inr(price) + " · Previous " + inr(previous),
    change: difference === 0 ? "Same price" : inr(Math.abs(difference)) + (difference < 0 ? " less" : " more") + " than last time",
  };
}
