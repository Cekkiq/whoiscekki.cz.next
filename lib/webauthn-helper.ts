import { headers } from "next/headers";
import { env } from "./env";

export async function getWebAuthnConfig() {
  const headersList = await headers();
  const host = headersList.get("host") || "localhost:3000";
  
  // Determine protocol (x-forwarded-proto if behind a proxy, otherwise http for local, https for others)
  const proto = headersList.get("x-forwarded-proto") || 
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  
  const currentOrigin = `${proto}://${host}`;
  const appUrl = env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  
  let hostName = host.split(":")[0];
  const isIP = (name: string) => /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(name) || name.includes(":");
  
  let rpID = "localhost";
  
  if (!isIP(hostName)) {
    rpID = hostName;
  } else {
    // If the host header is an IP address (e.g. accessed on local network IP),
    // WebAuthn will not work on this origin, but we can fallback to the configured
    // NEXT_PUBLIC_APP_URL domain if it's not an IP address.
    try {
      const appHostname = new URL(appUrl).hostname;
      if (!isIP(appHostname)) {
        rpID = appHostname;
      }
    } catch (e) {
      // ignore URL parsing error
    }
  }

  // Construct a list of expected origins for WebAuthn validation
  const expectedOrigin = Array.from(new Set([
    currentOrigin,
    appUrl,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://whoiscekki.cz"
  ]));

  return {
    rpID,
    expectedOrigin,
  };
}
