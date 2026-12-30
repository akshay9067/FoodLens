import { GeistSans } from "geist/font/sans";
import Head from "next/head";
import { ThemeProvider } from "../context/ThemeContext";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "../styles/page.module.css";
import "../styles/globals.css";
import { IoMoonOutline, IoSunnyOutline, IoScanOutline, IoWalletOutline, IoPersonOutline, IoLeaf } from "react-icons/io5";
import { useTheme } from "../context/ThemeContext";
import { Toaster } from "react-hot-toast";
import { supabase } from "../utils/supabaseClient";

function Header({ session }) {
  const { theme, toggleTheme } = useTheme();
  const { pathname, query } = useRouter();
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.headerTitle}>
        <span><IoLeaf /></span>FoodLens
      </Link>
      <nav className={styles.headerControls}>
        {session ? [
          ["/scan", "Scan", IoScanOutline], ["/tracker", "Tracker", IoWalletOutline],
          ["/profile", "Profile", IoPersonOutline],
        ].map(([href, label, Icon]) => (
          <Link key={href} href={query.demo === "1" && href !== "/scan" ? href + "?demo=1" : href} aria-current={pathname === href ? "page" : undefined}>
            <Icon />{label}
          </Link>
        )) : pathname !== "/login" && <Link href="/login">Log in</Link>}
        <button onClick={toggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? <IoSunnyOutline /> : <IoMoonOutline />}
        </button>
      </nav>
    </header>
  );
}

export default function App({ Component, pageProps }) {
  const { query, pathname } = useRouter();
  const demo = query.demo === "1" && ["/profile", "/tracker"].includes(pathname);
  const [session, setSession] = useState(null);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setSession(session);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription?.unsubscribe();
  }, []);



  return (
    <ThemeProvider>
      <Head>
        <title>FoodLens</title>
        <meta
          name="description"
          content="Analyse Indian groceries and track your spending in rupees."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <meta name="theme-color" content="#faf9f3" />
        <link rel="manifest" href="/api/manifest" />
        <link rel="icon" href="/icon-192x192.png" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="FoodLens" />
      </Head>
      <div className={GeistSans.className}>
        <Header session={session} />
        <Component key={demo ? "demo" : "regular"} {...pageProps} demo={demo} />
        <Toaster
          position="top-left"
          toastOptions={{
            className: "",
            duration: 5000,
            removeDelay: 1000,
            style: {
              background: "hsl(var(--muted))",
              color: "hsl(var(--foreground))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "var(--radius)",
              boxShadow: "0 0 0 1px hsl(var(--primary) / .5)",
            },
          }}
        />
      </div>
      
    </ThemeProvider>
  );
}
