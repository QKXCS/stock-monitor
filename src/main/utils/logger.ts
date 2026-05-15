import { app } from 'electron';
import path from 'path';
import fs from 'fs';

const LOG_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'] as const;
type LogLevel = typeof LOG_LEVELS[number];

class Logger {
  private logFile: string;

  constructor() {
    const userData = app.getPath('userData');
    this.logFile = path.join(userData, 'stock-monitor.log');
  }

  private write(level: LogLevel, message: string, extra?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString();
    const extraStr = extra ? ' ' + JSON.stringify(extra) : '';
    const line = `[${timestamp}] [${level}] ${message}${extraStr}\n`;

    console.log(line.trim());
    try {
      fs.appendFileSync(this.logFile, line);
    } catch {
      // silent
    }
  }

  debug(msg: string, extra?: Record<string, unknown>): void { this.write('DEBUG', msg, extra); }
  info(msg: string, extra?: Record<string, unknown>): void { this.write('INFO', msg, extra); }
  warn(msg: string, extra?: Record<string, unknown>): void { this.write('WARN', msg, extra); }
  error(msg: string, extra?: Record<string, unknown>): void { this.write('ERROR', msg, extra); }
}

export const logger = new Logger();
