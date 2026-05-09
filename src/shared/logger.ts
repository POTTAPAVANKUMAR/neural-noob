/**
 * Agentis - Structured Logger
 * Color-coded logging with emoji prefixes for pipeline visibility
 */

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'debug' | 'step';

const PREFIXES: Record<LogLevel, string> = {
  info: `${COLORS.blue}ℹ️  INFO${COLORS.reset}`,
  success: `${COLORS.green}✅ DONE${COLORS.reset}`,
  warn: `${COLORS.yellow}⚠️  WARN${COLORS.reset}`,
  error: `${COLORS.red}❌ ERROR${COLORS.reset}`,
  debug: `${COLORS.dim}🔍 DEBUG${COLORS.reset}`,
  step: `${COLORS.cyan}🔄 STEP${COLORS.reset}`,
};

export class Logger {
  private context: string;

  constructor(context: string) {
    this.context = context;
  }

  private log(level: LogLevel, message: string, data?: unknown): void {
    const timestamp = new Date().toISOString().split('T')[1]?.split('.')[0];
    const prefix = PREFIXES[level];
    const ctx = `${COLORS.magenta}[${this.context}]${COLORS.reset}`;

    console.log(`${timestamp} ${prefix} ${ctx} ${message}`);
    if (data) {
      console.log(`${COLORS.dim}${JSON.stringify(data, null, 2)}${COLORS.reset}`);
    }
  }

  info(message: string, data?: unknown): void {
    this.log('info', message, data);
  }

  success(message: string, data?: unknown): void {
    this.log('success', message, data);
  }

  warn(message: string, data?: unknown): void {
    this.log('warn', message, data);
  }

  error(message: string, data?: unknown): void {
    this.log('error', message, data);
  }

  debug(message: string, data?: unknown): void {
    this.log('debug', message, data);
  }

  step(message: string, data?: unknown): void {
    this.log('step', message, data);
  }

  banner(title: string): void {
    const line = '═'.repeat(50);
    console.log(`\n${COLORS.cyan}╔${line}╗${COLORS.reset}`);
    console.log(`${COLORS.cyan}║${COLORS.reset} ${COLORS.bright}🧠 ${title.padEnd(47)}${COLORS.cyan}║${COLORS.reset}`);
    console.log(`${COLORS.cyan}╚${line}╝${COLORS.reset}\n`);
  }

  progress(current: number, total: number, label: string): void {
    const pct = Math.round((current / total) * 100);
    const filled = Math.round(pct / 5);
    const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
    console.log(`${COLORS.cyan}  [${bar}] ${pct}% ${label}${COLORS.reset}`);
  }
}

export const createLogger = (context: string): Logger => new Logger(context);
