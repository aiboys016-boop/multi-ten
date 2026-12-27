export const INSTALL_LOCK = "cloudflare:env";

export function isInstalled(): boolean {
  return process.env.APP_INSTALLED === "true";
}

export function writeInstallLock(_info: Record<string, unknown>): void {
  // Cloudflare Workers deployment is pre-provisioned against Neon via APP_INSTALLED=true
}
