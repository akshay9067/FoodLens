import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Html5Qrcode } from "html5-qrcode";
import { useRouter } from "next/router";
import { IoCameraOutline, IoArrowForward, IoCreateOutline, IoBarcodeOutline } from "react-icons/io5";
import styles from "../styles/page.module.css";
import { supabase } from "../utils/supabaseClient";
import { getUserScannedProducts } from "../utils/productHistory";
import ProductList from "../components/ProductList";
import ProductResults from "../components/ProductResults";
import LabelEntry from "../components/LabelEntry";

function Camera({ onScan, onClose }) {
  const [error, setError] = useState("");
  useEffect(() => {
    const scanner = new Html5Qrcode("reader");
    let active = true;
    const start = scanner.start({ facingMode: "environment" }, { fps: 8 }, text => {
      if (active && /^\d{8,13}$/.test(text)) {
        active = false;
        onScan(text);
      }
    }, () => {});
    start.catch(() => {
      if (active) setError("Camera unavailable. Allow camera access or enter a barcode.");
    });
    return () => {
      active = false;
      start.then(() => scanner.stop()).then(() => scanner.clear()).catch(() => {});
    };
  }, [onScan]);
  return (
    <section className={styles.panel}>
      <h1>Scan the barcode</h1>
      <p>Keep the entire barcode in view.</p>
      <div id="reader" />
      {error && <p role="alert">{error}</p>}
      <button onClick={onClose}>Close camera</button>
    </section>
  );
}

export default function ScanPage() {
  const router = useRouter();
  const [step, setStep] = useState("scan");
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState(null);
  const [amount, setAmount] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function selectProduct(item) {
    setProduct(item);
    setAmount(item.serving || item.basis);
    setStep("portion");
    setError("");
  }

  const lookup = useCallback(async (code) => {
    setBarcode(code);
    setError("");
    setStep("loading");
    try {
      const response = await fetch(`/api/product?barcode=${encodeURIComponent(code)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      selectProduct(data.product);
    } catch (err) {
      setError(err.message);
      setStep("label");
    }
  }, []);

  const { isReady, query: { purchase, barcode: queryBarcode }, replace } = router;
  useEffect(() => {
    if (!isReady) return;
    let active = true;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      if (!session) return replace("/login");
      if (purchase) {
        const { data } = await getUserScannedProducts(session.user.id, 5);
        if (!active) return;
        const scan = data?.find(row => String(row.id) === purchase);
        if (scan?.product) {
          setProduct(scan.product);
          setAmount(scan.amount);
          setPrice(scan.price);
          setSaved(true);
          setStep("results");
        } else if (scan?.barcode) lookup(scan.barcode);
        else setError("This purchase is unavailable.");
      } else if (queryBarcode) lookup(queryBarcode);
    }
    load();
    return () => { active = false; };
  }, [lookup, replace, isReady, purchase, queryBarcode]);

  function reset() {
    setStep("scan");
    setPrice("");
    setBarcode("");
    setProduct(null);
    setError("");
    setSaved(false);
    if (router.query.purchase || router.query.barcode) router.replace("/scan", undefined, { shallow: true });
  }

  return (
    <main className={styles.scanPage}>
      {step === "scan" && <>
        {error && <p role="status" className={styles.notice}>{error}</p>}
        <section className={styles.scanner}>
          <div className={styles.scanPhoto} />
          <div className={styles.scanControls}>
            <h1>Scan a product</h1>
            <p>Check the nutrition and price of your groceries.</p>
            <button className={styles.button} onClick={() => setStep("camera")}><IoCameraOutline /> Open camera</button>
            <div className={styles.divider}>or</div>
            <form onSubmit={e => { e.preventDefault(); lookup(barcode); }}>
              <label htmlFor="barcode">Enter a barcode</label>
              <div className={styles.barcodeInput}>
                <IoBarcodeOutline />
                <input id="barcode" inputMode="numeric" pattern="[0-9]{8,13}" required maxLength={13}
                  placeholder="8–13 digits" value={barcode} onChange={e => setBarcode(e.target.value.replace(/\D/g, ""))} />
                <button className={styles.button}>Search <IoArrowForward /></button>
              </div>
            </form>
            <button className={styles.textButton} onClick={() => setStep("label")}><IoCreateOutline /> Enter label details manually</button>
          </div>
        </section>
        <ProductList onSelect={item => {
          setBarcode(item.barcode);
          selectProduct(item);
        }} />
      </>}
      {step === "camera" && <Camera onScan={lookup} onClose={reset} />}
      {step === "loading" && <p role="status">Looking up your product…</p>}
      {step === "label" && <>
        {error && <p role="status" className={styles.notice}>{error} You can still analyse the nutrition label below.</p>}
        <LabelEntry barcode={barcode} product={product} onSubmit={selectProduct} onBack={product ? () => setStep("portion") : reset} />
      </>}
      {step === "portion" && (
        <form className={styles.panel} onSubmit={e => { e.preventDefault(); setStep("results"); }}>
          {product.image && <Image className={styles.productImage} src={product.image} width={112} height={112} unoptimized alt="" />}
          <h1>{product.productName}</h1>
          <p>{[product.brands, product.quantity, product.barcode].filter(Boolean).join(" · ")}</p>
          <button type="button" className={styles.textButton} onClick={() => setStep("label")}>
            <IoCreateOutline /> {Object.keys(product.values).length ? "Edit label details" : "Add nutrition details"}
          </button>
          <div className={styles.fields}>
            <label>Amount consumed ({product.unit})
              <input type="number" required min="0.01" step="any" value={amount} onChange={e => setAmount(e.target.value)} />
            </label>
            <label>Price paid for the pack (₹)
              <input type="number" min="0.01" step="0.01" value={price} placeholder="Optional" onChange={e => setPrice(e.target.value)} />
            </label>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={reset}>Back</button>
            <button className={styles.button}>Analyse product <IoArrowForward /></button>
          </div>
        </form>
      )}
      {step === "results" && <ProductResults product={product} amount={Number(amount)} price={price} saved={saved}
        onSaved={() => setSaved(true)} onBack={() => setStep("portion")} onReset={reset} />}
    </main>
  );
}
