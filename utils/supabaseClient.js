import { createClient } from "@supabase/supabase-js";

export const localMode = process.env.NEXT_PUBLIC_LOCAL_AUTH === "true";

async function request(action, payload) {
  try {
    const response = await fetch("/api/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Local request failed.");
    return { ...result, error: null };
  } catch (error) {
    return { user: null, data: null, error };
  }
}

const listeners = new Set();

async function authRequest(action, credentials) {
  const { user, error } = await request(action, credentials);
  const session = user ? { user } : null;
  if (action !== "session" && !error) {
    for (const listener of listeners) listener(user ? "SIGNED_IN" : "SIGNED_OUT", session);
  }
  return { data: { user, session }, error };
}

const localAuth = {
  getSession: () => authRequest("session"),
  getUser: () => authRequest("session"),
  signUp: credentials => authRequest("signup", credentials),
  signInWithPassword: credentials => authRequest("login", credentials),
  signOut: () => authRequest("logout"),
  onAuthStateChange(listener) {
    listeners.add(listener);
    authRequest("session").then(({ data }) => {
      if (listeners.has(listener)) listener("INITIAL_SESSION", data.session);
    });
    return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
  },
};

export const supabase = localMode
  ? { auth: localAuth }
  : createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export async function apiAuthHeaders() {
  if (localMode) return {};
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.access_token) throw new Error("Please sign in again.");
  return { Authorization: `Bearer ${session.access_token}` };
}

export async function readRecords(collection, userId) {
  if (!localMode) {
    const query = supabase.from(collection).select("*").eq("user_id", userId);
    return collection === "product_history" ? query.order("scanned_at", { ascending: false }) : query;
  }
  return request("read", { collection });
}

export async function saveRecord(collection, fields) {
  if (localMode) return request("save", { collection, fields });
  const table = supabase.from(collection);
  return ["user_goals", "savings_challenges"].includes(collection)
    ? table.upsert(fields, { onConflict: "user_id" })
    : table.insert([fields]);
}
