import { useState } from "react";
import { nutrients } from "../utils/nutrition";
import styles from "../styles/page.module.css";

export default function LabelEntry({ barcode, product, onSubmit, onBack }) {
  const [unit, setUnit] = useState(product?.unit || "g");
  const [basis, setBasis] = useState(product?.basis === 100 || !product ? "100" : "serving");
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {};
    for (const { key } of nutrients) {
      if (data.get(key) !== "") values[key] = Number(data.get(key));
    }
    if (!Object.keys(values).length) return setError("Enter at least one value from the nutrition label.");
    if (values.added > values.sugar) return setError("Added sugar cannot exceed total sugar.");
    const amount = basis === "100" ? 100 : Number(data.get("serving"));
    onSubmit({
      barcode, productName: data.get("name").trim(), brands: data.get("brand").trim(),
      category: data.get("category").trim(), unit, basis: amount, serving: amount, values,
      image: product?.image, ingredients: product?.ingredients,
      allergens: data.get("allergens").split(",").map(item => item.trim()).filter(Boolean),
    });
  }

  return (
    <form className={styles.panel} onSubmit={submit}>
      <h1>Enter the food label</h1>
      <p>Use one column from the nutrition table on your pack. Leave missing values blank.</p>
      <div className={styles.fields}>
        <label>Product name<input name="name" required pattern=".*\S.*" defaultValue={product?.productName} /></label>
        <label>Brand<input name="brand" defaultValue={product?.brands} /></label>
        <label>Allergens on the pack<input name="allergens" placeholder="e.g. Milk, wheat, peanuts" defaultValue={product?.allergens?.join(", ")} /></label>
        <label>Category<input name="category" placeholder="e.g. Namkeen" defaultValue={product?.category} /></label>
        <label>Unit<select value={unit} onChange={e => setUnit(e.target.value)}><option value="g">Grams (g)</option><option value="ml">Millilitres (ml)</option></select></label>
        <label>Label values<select value={basis} onChange={e => setBasis(e.target.value)}><option value="100">Per 100 {unit}</option><option value="serving">Per serving</option></select></label>
        {basis === "serving" && <label>Serving size ({unit})<input type="number" name="serving" min="0.01" step="any" required defaultValue={product?.serving} /></label>}
        {nutrients.map(({ key, name, unit }) => (
          <label key={key}>{name} ({unit})<input type="number" name={key} min="0" step="any" defaultValue={product?.values[key]} placeholder="—" /></label>
        ))}
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}><button type="button" onClick={onBack}>Back</button><button className={styles.button}>Continue</button></div>
    </form>
  );
}
