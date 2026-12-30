import DemoAnalysis, { DemoLink } from "../components/DemoAnalysis";
import Image from "next/image";
import { demoPurchases } from "../utils/demoPurchases";
import { inr, purchasePrice } from "../utils/money";
import { useRouter } from "next/router";
import styles from "../styles/page.module.css";
import toast from "react-hot-toast";
import { IoPersonCircle, IoLogOutOutline } from "react-icons/io5";
import { supabase } from "../utils/supabaseClient";
import { getUserScannedProducts, getUserStats } from "../utils/productHistory";
import { useEffect, useState } from "react";
import UserInsights from "../components/UserInsights";
import AIInsights from "../components/AIInsights";

export default function ProfilePage({ demo }) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [userStats, setUserStats] = useState({
    totalScans: 0,
    averagePrice: 0,
    totalSpent: 0,
  });
  const [isLoading, setIsLoading] = useState(true);


  useEffect(() => {
    if (!router.isReady) return;
    if (demo) {
      const purchases = demoPurchases();
      const totalSpent = purchases.reduce((sum, item) => sum + item.price, 0);
      setUserStats({ totalScans: purchases.length, totalSpent, averagePrice: totalSpent / purchases.length });
      setIsLoading(false);
      return;
    }
    const getUser = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.error("Error fetching user:", error);
        return;
      }

      if (!session) {
        router.push("/login");
        return;
      }

      setUserEmail(session.user.email);
      setUserId(session.user.id);

      const [scanHistory, stats] = await Promise.all([
        getUserScannedProducts(session.user.id, 5),
        getUserStats(session.user.id),
      ]);

      if (scanHistory.data) {
        setRecentScans(scanHistory.data);
      }

      if (stats.data) {
        setUserStats(stats.data);
      }

      setIsLoading(false);
    };

    getUser();
  }, [router, demo]);



  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      toast.success("Logged out successfully");
      router.push("/login");
    } catch (error) {
      console.error("Error logging out:", error);
      toast.error("Failed to log out");
    }
  };

  const handleScanClick = (id) => {
    router.push(`/scan?purchase=${id}`);
  };

  if (isLoading) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.loadingScreen}>
            <p>Loading profile…</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.profileContainer}>
          <DemoLink page="/profile" demo={demo} />
          {!demo && <div className={styles.profileHeader}>
            <IoPersonCircle size={80} className={styles.profileIcon} />
            <h1 className={styles.profileName}>
              {userEmail ? userEmail.split("@")[0] : "Loading..."}
            </h1>
            <p className={styles.profileEmail}>{userEmail || "Loading..."}</p>
            <div className={styles.logoutButtonContainer}>
              <button onClick={handleLogout} className={styles.logoutButton}>
                <IoLogOutOutline size={16} />
                Sign Out
              </button>
            </div>
          </div>}

          <div className={styles.statsSection}>
            <div className={styles.statCard}>
              <h3>Saved purchases</h3>
              <p>{userStats.totalScans}</p>
            </div>
            <div className={styles.statCard}>
              <h3>Total spent (INR)</h3>
              <p>{inr(userStats.totalSpent)}</p>
            </div>
            <div className={styles.statCard}>
              <h3>Average price</h3>
              <p>{inr(userStats.averagePrice)}</p>
            </div>
          </div>

          {demo ? <DemoAnalysis /> : <div className={styles.recentlyScanned}>
            {recentScans.length > 0 ? (
              <>
                <h3>Recent Items</h3>
                <div className={styles.scanList}>
                  {recentScans.map((scan) => (
                    <button
                      key={scan.id}
                      className={styles.scanItem}
                      onClick={() => handleScanClick(scan.id)}
                      style={{ cursor: "pointer" }}
                    >
                      {scan.image_url && (
                        <Image
                          src={scan.image_url}
                          alt={scan.product_name}
                          width={60}
                          height={60}
                          className={styles.scanItemImage}
                          unoptimized
                        />
                      )}
                      <div className={styles.scanItemInfo}>
                        <h4>
                          {scan.product_name}{scan.brand && " · " + scan.brand}
                        </h4>
                        <div className={styles.scanItemDetailsContainer}>
                          {scan.price && (
                            <span>
                              {purchasePrice(scan)}
                            </span>
                          )}
                          {scan.nutriscore && scan.nutriscore !== "unknown" && (
                            <span>
                              Nutri-Score: <strong>{scan.nutriscore.toUpperCase()}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className={styles.noScans}>No items scanned yet</p>
            )}
          </div>}

          {userId && (
            <div className={styles.aiInsightsSection}>
              <AIInsights userId={userId} />
            </div>
          )}

          {userId && (
            <div className={styles.aiInsightsSection}>
              <UserInsights userId={userId} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
