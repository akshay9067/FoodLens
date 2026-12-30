import Link from "next/link";
import { IoChevronForward } from "react-icons/io5";
import { indianProducts } from "../utils/nutrition";
import styles from "../styles/page.module.css";

export default function ProductList({ onSelect }) {
  return (
    <section className={styles.examples}>
      <h2>Try an Indian product</h2>
      <div>{indianProducts.map(item => {
        const content = (
          <>
            <span>{item.productName}<small>{item.category} &middot; {item.serving} {item.unit} portion</small></span>
            <IoChevronForward />
          </>
        );
        return onSelect
          ? <button key={item.barcode} onClick={() => onSelect(item)}>{content}</button>
          : <Link key={item.barcode} href={`/scan?barcode=${item.barcode}`}>{content}</Link>;
      })}</div>
    </section>
  );
}
