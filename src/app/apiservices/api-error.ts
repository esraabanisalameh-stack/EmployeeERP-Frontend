import { HttpErrorResponse } from '@angular/common/http';

/**
 * Extracts the most useful human-readable message from an ASP.NET Core error response.
 *
 * Handles:
 *  - 400 ProblemDetails from [ApiController] model validation ({ title, errors: { field: [msg] } })
 *  - 500 developer exception text from Oracle RAISE_APPLICATION_ERROR ("ORA-20010: Payroll record already exists...")
 *  - plain string bodies and network failures (status 0)
 */
export function extractApiError(err: unknown, fallback: string): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return `${fallback}: cannot reach the API server`;

  const body = err.error;

  if (body && typeof body === 'object') {
    const errors = (body as { errors?: Record<string, string[]> }).errors;
    if (errors && typeof errors === 'object') {
      const msgs = Object.values(errors).flat().filter(m => !!m);
      if (msgs.length) return msgs.join(' ');
    }
    const title = (body as { title?: string; message?: string }).message || (body as { title?: string }).title;
    if (title) return title;
  }

  if (typeof body === 'string' && body.trim()) {
    // Custom business-rule errors raised from PL/SQL packages (ORA-20000 .. ORA-20999)
    const custom = body.match(/ORA-20\d{3}:\s*([^\r\n]+)/);
    if (custom) return custom[1].trim();
    const ora = body.match(/ORA-\d{5}:\s*([^\r\n]+)/);
    if (ora) return ora[0].trim();
    const firstLine = body.split(/\r?\n/)[0].trim();
    if (firstLine && firstLine.length < 300 && !firstLine.startsWith('<')) return firstLine;
  }

  return `${fallback} (HTTP ${err.status})`;
}
