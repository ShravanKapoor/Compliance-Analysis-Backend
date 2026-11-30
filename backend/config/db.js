import dns from "node:dns";
import mongoose from "mongoose";

// Some networks (common on Windows) refuse the DNS "SRV" lookup that
// mongodb+srv:// connection strings need, failing with
// "querySrv ECONNREFUSED". When that happens, retry the lookup through
// public DNS servers.
export const FALLBACK_DNS_SERVERS = ["1.1.1.1", "8.8.8.8"];

const isSrvLookupError = (err) => /\bquery(Srv|Txt)\b/.test(err?.message || "");

export const connectWithDnsFallback = async (url, connect = (u) => mongoose.connect(u)) => {
  try {
    return await connect(url);
  } catch (err) {
    if (!url?.startsWith("mongodb+srv://") || !isSrvLookupError(err)) throw err;
    console.warn(
      `MongoDB address lookup failed (${err.message}). Retrying with public DNS servers ${FALLBACK_DNS_SERVERS.join(", ")}…`,
    );
    dns.setServers(FALLBACK_DNS_SERVERS);
    return connect(url);
  }
};

export const db = async () => {
  if (!process.env.MONGO_URL) {
    console.log("MONGO_URL is not set. Add it to backend/.env (see backend/.env.example).");
    process.exit(1);
  }
  try {
    await connectWithDnsFallback(process.env.MONGO_URL);
    console.log("Database connected");
  } catch (err) {
    console.log(err.message);
    process.exit(1);
  }
};
