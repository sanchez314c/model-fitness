import { DbConfig } from "./types";
declare const DEFAULT_DB_PATH: string;
declare function createDbConfig(overrides?: Partial<DbConfig>): DbConfig;
declare function getConnectionString(config: DbConfig): string;
declare function validateConfig(config: DbConfig): boolean;
export { createDbConfig, getConnectionString, validateConfig, DEFAULT_DB_PATH };
//# sourceMappingURL=db-config.d.ts.map