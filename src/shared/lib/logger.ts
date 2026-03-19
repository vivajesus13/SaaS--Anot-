/**
 * logger.ts — Structured production logger.
 * 
 * Provides consistent, filterable logging for critical operational events.
 * In production: only errors and warnings are logged.
 * In development: all levels are logged.
 * 
 * Usage:
 *   import { logger } from '@/shared/lib/logger';
 *   logger.error('checkout', 'Order submission failed', { orderId, error });
 *   logger.warn('auth', 'Staff session expired', { staffId });
 *   logger.info('realtime', 'Order status updated', { orderId, status });
 */

type LogLevel = 'error' | 'warn' | 'info' | 'debug';
type LogModule = 
  | 'checkout' 
  | 'auth' 
  | 'realtime' 
  | 'printing' 
  | 'payment' 
  | 'storefront' 
  | 'dashboard' 
  | 'integration' 
  | 'cart'
  | 'general';

interface LogEntry {
  level: LogLevel;
  module: LogModule;
  message: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

const IS_PRODUCTION = import.meta.env.PROD;

function shouldLog(level: LogLevel): boolean {
  if (!IS_PRODUCTION) return true;
  // In production, only log errors and warnings
  return level === 'error' || level === 'warn';
}

function formatEntry(entry: LogEntry): string {
  return `[${entry.module.toUpperCase()}] ${entry.message}`;
}

function log(level: LogLevel, module: LogModule, message: string, data?: Record<string, unknown>) {
  if (!shouldLog(level)) return;

  const entry: LogEntry = {
    level,
    module,
    message,
    timestamp: new Date().toISOString(),
    data,
  };

  const formatted = formatEntry(entry);

  switch (level) {
    case 'error':
      console.error(formatted, data ?? '');
      break;
    case 'warn':
      console.warn(formatted, data ?? '');
      break;
    case 'info':
      console.info(formatted, data ?? '');
      break;
    case 'debug':
      console.debug(formatted, data ?? '');
      break;
  }
}

/**
 * Safe error serializer — extracts useful info from Error objects
 * for structured logging without losing stack traces.
 */
function serializeError(err: unknown): Record<string, unknown> {
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      stack: IS_PRODUCTION ? undefined : err.stack,
    };
  }
  return { raw: String(err) };
}

export const logger = {
  error: (module: LogModule, message: string, data?: Record<string, unknown>) =>
    log('error', module, message, data),
  warn: (module: LogModule, message: string, data?: Record<string, unknown>) =>
    log('warn', module, message, data),
  info: (module: LogModule, message: string, data?: Record<string, unknown>) =>
    log('info', module, message, data),
  debug: (module: LogModule, message: string, data?: Record<string, unknown>) =>
    log('debug', module, message, data),
  serializeError,
};
