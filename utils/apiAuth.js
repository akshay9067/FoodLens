import { currentUser } from "./localStore";
import { localMode } from "./supabaseClient";
import { supabaseServer } from "./supabaseServer";

export async function authenticateApiRequest(req) {
  if (localMode) {
    const user = currentUser(req);
    return user
      ? { user, error: null, status: 200 }
      : { user: null, error: "Please sign in again.", status: 401 };
  }

  if (!supabaseServer) {
    return { user: null, error: "Hosted authentication is not configured.", status: 503 };
  }

  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "");
  if (!match) return { user: null, error: "Please sign in again.", status: 401 };

  const { data, error } = await supabaseServer.auth.getUser(match[1]);
  if (error || !data?.user) {
    return { user: null, error: "Please sign in again.", status: 401 };
  }
  return { user: data.user, error: null, status: 200 };
}
