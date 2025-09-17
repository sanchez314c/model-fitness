declare const LOG_LEVELS: {
    readonly DEBUG: 0;
    readonly INFO: 1;
    readonly WARN: 2;
    readonly ERROR: 3;
};
type LogLevel = keyof typeof LOG_LEVELS;
declare function setLevel(level: LogLevel): void;
declare function debug(message: string, ...args: unknown[]): void;
declare function info(message: string, ...args: unknown[]): void;
declare function warn(message: string, ...args: unknown[]): void;
declare function error(message: string, ...args: unknown[]): void;
declare const logger: {
    debug: typeof debug;
    info: typeof info;
    warn: typeof warn;
    error: typeof error;
    setLevel: typeof setLevel;
};
export default logger;
//# sourceMappingURL=logger.d.ts.map