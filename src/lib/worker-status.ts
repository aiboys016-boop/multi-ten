export async function getWorkerStatus(): Promise<{ online: boolean; lastSeen: Date | null }> {
  return { online: false, lastSeen: null };
}
export async function workerHeartbeat(): Promise<{ online: false; mode: "serverless" }> {
  return { online: false, mode: "serverless" };
}
export async function isWorkerOnline(): Promise<boolean> {
  return false;
}
