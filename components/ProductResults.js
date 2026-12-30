import { useState } from "react";
import Image from "next/image";
import { IoCheckmark, IoSparklesOutline, IoWarningOutline } from "react-icons/io5";
import toast from "react-hot-toast";
import styles from "../styles/page.module.css";
import { apiAuthHeaders, supabase } from "../utils/supabaseClient";
import { saveAIInsight } from "../utils/aiInsights";
import { saveProductScan } from "../utils/productHistory";
import { nutrients, forPortion, referenceUrl, highSugarWarning, sugarGuide } from "../utils/nutrition";
import { inr } from "../utils/money";

const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const insightLabels = {
  health: "Nutrition", price: "Price", alternatives: "Alternatives", usage: "Serving ideas",
  environmental: "Environmental impact", recycling: "Recycling",
};

export default function ProductResults({ product, price, amount, saved, onSaved, onBack, onReset }) {
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [alternatives, setAlternatives] = useState(null);
  const portion = forPortion(product, amount);
  const sugarWarning = highSugarWarning(product, amount);
  const allergens = product.allergens?.filter(Boolean) || [];
  const rows = nutrients.filter(item => Number.isFinite(product.values[item.key]));
  const portionLabel = `${format.format(amount)} ${product.unit}`;

  async function save() {
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { error } = await saveProductScan(user.id, product, Number(price), amount);
      if (error) throw error;
      onSaved();
      toast.success("Purchase saved");
    } catch (error) {
      toast.error(error.message || "Could not save the purchase.");
    } finally {
      setBusy(false);
    }
  }

  async function getInsights() {
    setBusy(true);
    try {
      const authHeaders = await apiAuthHeaders();
      const response = await fetch("/api/ai/suggest", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ productInfo: { ...product, amount, nutrients: portion }, price }),
      });
      const data = await response.json();
      if (!response.ok || !data.suggestions) throw new Error(data.error);
      setSuggestions(data.suggestions);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        for (const [key, value] of Object.entries(data.suggestions)) {
          if (value && insightLabels[key]) {
            await saveAIInsight(user.id, product.barcode, key, value, product.productName, product.image);
          }
        }
      }
    } catch (error) {
      toast.error(error.message || "Could not load AI insights.");
    } finally {
      setBusy(false);
    }
  }

  async function findAlternatives() {
    setBusy(true);
    try {
      const params = new URLSearchParams({ category: product.categoryTag, barcode: product.barcode });
      if (product.nutriscore) params.set("nutriscore", product.nutriscore);
      const response = await fetch(`/api/alternatives?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error();
      setAlternatives(data.alternatives);
    } catch {
      toast.error("Could not reach the product catalogue. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.resultsStep}>
      <div className={styles.productHeader}>
        {product.image && <Image className={styles.productImage} src={product.image} width={112} height={112} unoptimized alt="" />}
        <div>
          <h1>{product.productName}</h1>
          <p>{[product.brands, product.quantity, product.category].filter(Boolean).join(" · ")}</p>
          {product.source ? <a href={product.source} target="_blank" rel="noreferrer">View product source ↗</a> : <small>Label entered manually</small>}
        </div>
        {price && <div className={styles.priceCard}><small>Pack price</small><strong>{inr(price)}</strong></div>}
      </div>
      {(sugarWarning || allergens.length > 0) && (
        <div className={styles.foodWarnings} role="alert">
          {sugarWarning && (
            <p><IoWarningOutline aria-hidden="true" /><span>
              <strong>High sugar</strong> — {format.format(sugarWarning.grams)} g of {sugarWarning.addedOnly ? "added" : "total"} sugars per {format.format(sugarWarning.size)} {product.unit}.
              {" "}<a href={sugarGuide} target="_blank" rel="noreferrer">Sugar guide</a>
            </span></p>
          )}
          {allergens.length > 0 && (
            <p><IoWarningOutline aria-hidden="true" /><span>
              <strong>Reported allergens</strong> — {allergens.join(", ")}. Check the package label.
            </span></p>
          )}
        </div>
      )}
      <div className={styles.actions}>
        <button onClick={onReset}>Scan another</button>
        {!saved && <button onClick={onBack}>Edit serving or price</button>}
        {price && <button className={styles.button} disabled={busy || saved} onClick={save}>
          {saved ? <><IoCheckmark /> Saved</> : "Save purchase"}
        </button>}
      </div>
      <div className={styles.analysis}>
        <section>
          <h2>Nutrition per {portionLabel}</h2>
          {rows.length ? <>
            <table>
              <thead><tr><th>Nutrient</th><th>Per {product.basis} {product.unit}</th><th>Your portion</th></tr></thead>
              <tbody>{rows.map(({ key, name, unit }) => (
                <tr key={key}><td>{name}</td><td>{format.format(product.values[key])} {unit}</td>
                  <td>{format.format(product.values[key] * amount / product.basis)} {unit}</td></tr>
              ))}</tbody>
            </table>
            <small>Only available nutrient values are shown.</small>
          </> : <p>No nutrition data available. Edit the label to enter values from your pack.</p>}
        </section>
        <section>
          <h2>Daily reference intake</h2>
          <p>How much this portion contributes for an average adult.</p>
          {rows.filter(row => row.daily).map(({ key, name, daily }) => {
            const percent = product.values[key] * amount / product.basis / daily * 100;
            return <div key={key} className={styles.reference}>
              <span>{name}<strong>{format.format(percent)}%</strong></span>
              <progress aria-label={name} value={percent} max="100" />
            </div>;
          })}
          {!rows.some(row => row.daily) && <p>No reference values available for these nutrients.</p>}
          <a href={referenceUrl} target="_blank" rel="noreferrer">FSSAI labelling reference ↗</a>
        </section>
      </div>
      <div className={styles.details}>
        {product.nutriscore && <p>Nutri-Score {product.nutriscore.toUpperCase()}</p>}
        {product.vegetarian && <p>Listed as vegetarian</p>}
        {!allergens.length && <small>Allergen information unavailable. Check the package label.</small>}
        {product.ingredients && <details><summary>Ingredients</summary><p>{product.ingredients}</p></details>}
        {product.packaging && <details><summary>Packaging</summary><p>{product.packaging}</p></details>}
        {product.categoryTag && !alternatives && <button disabled={busy} onClick={findAlternatives}>Find similar products in India</button>}
        {alternatives && <div>{alternatives.length ? alternatives.map(item => (
          <p key={item.barcode}>{item.name} · {item.brand}</p>
        )) : <p>No similar products found in India.</p>}</div>}
        {!suggestions && <button disabled={busy} onClick={getInsights}><IoSparklesOutline /> Get AI insights</button>}
        {suggestions && Object.entries(suggestions).map(([key, value]) => value && insightLabels[key] && (
          <details key={key}><summary>{insightLabels[key]}</summary><p>{value}</p></details>
        ))}
      </div>
    </section>
  );
}
