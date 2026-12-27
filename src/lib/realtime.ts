export async function publish(_channel: string, _event: string, _payload: unknown): Promise<void> {
  // No Socket.IO server on Cloudflare Workers
}
export function orgChannel(orgId: string): string {
  return `org:${orgId}`;
}
