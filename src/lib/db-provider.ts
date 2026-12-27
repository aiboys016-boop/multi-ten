export type DatabaseProvider = "postgresql" | "mysql";

export function databaseProvider(_env?: Record<string, string | undefined>): DatabaseProvider {
  return "postgresql";
}

export function isMysql(): boolean {
  return false;
}
