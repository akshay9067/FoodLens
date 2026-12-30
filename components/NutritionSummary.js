import { highSugarWarning, nutrients } from "../utils/nutrition";
import styles from "../styles/page.module.css";

export default function NutritionSummary({ scans = [] }) {
  const totals = nutrients.map(({ name, unit }) => {
    const key = `${name} (${unit})`;
    const values = scans
      .map(scan => Number(scan.nutrients?.[key]))
      .filter(Number.isFinite);
    return { name, unit, total: values.reduce((sum, value) => sum + value, 0), count: values.length };
  }).filter(item => item.count > 0);
  const sugarTotal = totals.find(item => item.name === "Total sugars");
  const highSugarProducts = [...new Set(scans.flatMap(scan => {
    const product = scan.product;
    if (!product?.values) return [];
    return highSugarWarning(product, Number(scan.amount) || product.serving || product.basis)
      ? [scan.product_name || product.productName]
      : [];
  }))];

  return (
    <section className={styles.nutritionSummary} aria-label="Combined nutrition totals">
      <h3>Combined nutrition</h3>
      <p>Totals across {scans.length} scanned product{scans.length === 1 ? "" : "s"}, using each saved scan portion.</p>
      {highSugarProducts.length > 0 && <div className={styles.nutritionAlert} role="alert">
        <strong>High sugar alert</strong>
        <p>{highSugarProducts.join(", ")} {highSugarProducts.length === 1 ? "is" : "are"} high in sugar. Try limiting these products and choosing water or lower-sugar options.</p>
        {sugarTotal && <small>Combined total sugars across your scans: {Number(sugarTotal.total.toFixed(2))} g.</small>}
      </div>}
      {totals.length ? <div className={styles.nutritionTotals}>
        {totals.map(item => <article className={styles.nutritionTotal} key={item.name}>
          <span>{item.name}</span>
          <strong>{Number(item.total.toFixed(2))} {item.unit}</strong>
          {item.count < scans.length && <small>Available for {item.count} of {scans.length} scans</small>}
        </article>)}
      </div> : <p>No nutrition values are available for these scans yet.</p>}
    </section>
  );
}
