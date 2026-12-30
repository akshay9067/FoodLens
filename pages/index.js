import ProductList from "../components/ProductList";
import Image from "next/image";
import Link from "next/link";
import { IoArrowForward, IoLogoGithub, IoScanOutline, IoLeafOutline, IoWalletOutline } from "react-icons/io5";
import styles from "../styles/page.module.css";

export default function HomePage() {
  return (
    <main className={styles.home}>
      <section className={styles.hero}>
        <div>
          <h1>Know your food.<br /><em>Track your spend.</em></h1>
          <p>Scan Indian groceries, read nutrition labels by serving and keep track of every rupee you spend.</p>
          <Link className={styles.button} href="/scan">Start scanning <IoArrowForward /></Link>
        </div>
        <Image priority width={1254} height={1254} src="/indian-groceries.png" alt="A green grocery bag filled with lentils, spices, biscuits and fresh produce" />
      </section>
      <ProductList />
      <section className={styles.features}>
        <div><IoScanOutline /><h2>Scan a barcode</h2><p>Use your camera or type the number on the pack.</p></div>
        <div><IoLeafOutline /><h2>Check your serving</h2><p>See added sugar, sodium and other nutrients for your portion.</p></div>
        <div><IoWalletOutline /><h2>Plan your budget</h2><p>Save purchases in ₹ and follow your spending over time.</p></div>
      </section>
      <footer className={styles.footerSection}>
        <div>Created by Team Kanyarashi <span>Karthik &amp; Akshay</span></div>
        <a href="https://github.com/akshay9067/FoodLens"><IoLogoGithub /> GitHub Repository</a>
      </footer>
    </main>
  );
}
