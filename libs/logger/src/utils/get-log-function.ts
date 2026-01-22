import { LogLevel } from '../constants';

/**
 * Returns the appropriate console function based on the log level
 * @param level The log level
 * @returns The appropriate console function
 */
export function getLogFunction(level: string) {
  switch (level) {
    case LogLevel.DEBUG:
      return console.debug;
    case LogLevel.INFO:
      return console.info;
    case LogLevel.WARN:
      return console.warn;
    case LogLevel.ERROR:
      return console.error;
    case LogLevel.HTTP:
      return console.log;
    case LogLevel.VERBOSE:
      return console.log;
    case LogLevel.SILLY:
      return console.log;
    default:
      return console.log;
  }
}
