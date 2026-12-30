import { useState } from "react";
import Link from "next/link";
import { indianProducts } from "../utils/nutrition";
import { demoAnalysis, demoPurchases } from "../utils/demoPurchases";
import NutritionSummary from "./NutritionSummary";
import styles from "../styles/page.module.css";

export function DemoLink({ demo, page }) {
  return (
    <div className={styles.demoBar}>
      {demo && <p><strong>Demo data</strong> · 8 sample purchases, separate from your account.</p>}
      <Link className={styles.button} href={demo ? page : page + "?demo=1"}>
        {demo ? "Exit demo" : "Show demo products"}
      </Link>
    </div>
  );
}

export default function DemoAnalysis() {
  const [tab, setTab] = useState("Health Analysis");
  const health = tab === "Health Analysis";
  return (
    <section className={styles.insightsContainer}>
      <h2>Demo product insights</h2>
      <div className={styles.insightTabs}>
        {["Health Analysis", "Price Analysis"].map(label => (
          <button key={label} aria-pressed={tab === label}
            className={tab === label ? styles.activeTab : ""} onClick={() => setTab(label)}>
            {label}
          </button>
        ))}
      </div>
      {health && <NutritionSummary scans={demoPurchases()} />}
      <div className={styles.demoGrid}>
        {indianProducts.map(product => {
          const analysis = demoAnalysis(product);
          return (
            <article key={product.barcode} className={styles.insightCard}>
              <h3>{product.productName}</h3>
              <small>{health ? product.serving + " " + product.unit + " serving" : product.quantity || product.category}</small>
              {health ? <>
                <p>{analysis.health}</p>
                {analysis.warning && <strong className={styles.error}>{analysis.warning}</strong>}
                {product.allergens?.length > 0 && <p className={styles.error}>Allergens: {product.allergens.join(", ")}</p>}
              </> : <>
                <p>{analysis.price}</p>
                <strong>{analysis.change}</strong>
              </>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
