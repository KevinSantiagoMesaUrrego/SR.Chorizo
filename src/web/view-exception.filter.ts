import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

function messageOf(ex: HttpException): string {
  const r: any = ex.getResponse();
  let msg = typeof r === 'string' ? r : Array.isArray(r?.message) ? r.message.join(', ') : r?.message ?? ex.message;
  if (Array.isArray(r?.faltantes)) msg += ': ' + r.faltantes.join('; ');
  return msg;
}

function backPath(req: Request): string {
  try {
    return new URL(String(req.headers.referer)).pathname || '/inicio';
  } catch {
    return '/inicio';
  }
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/**
 * En las páginas (no en la API) los errores no se muestran como JSON:
 * sin sesión -> /login; sin permiso -> inicio; errores de negocio vuelven a la página anterior
 * con un aviso; y un fallo inesperado se muestra en pantalla y se registra en la terminal.
 */
@Catch()
export class ViewExceptionFilter implements ExceptionFilter {
  private readonly log = new Logger('Páginas');

  catch(ex: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const enc = encodeURIComponent;

    if (ex instanceof HttpException) {
      const status = ex.getStatus();
      const msg = messageOf(ex);

      if (status === 401) {
        res.clearCookie('token');
        return res.redirect('/login' + (msg && msg !== 'Unauthorized' ? `?err=${enc(msg)}` : ''));
      }
      if (status === 403) {
        return res.redirect(`/inicio?err=${enc('No tienes permiso para esa sección')}`);
      }
      if (status < 500) {
        return res.redirect(`${backPath(req)}?err=${enc(msg)}`);
      }
    }

    // Fallo inesperado: se registra completo en la terminal y se muestra en la página.
    const err = ex as Error;
    this.log.error(`Error en ${req.method} ${req.originalUrl}: ${err?.message}`, err?.stack);
    if (res.headersSent) return;
    res.status(500).type('html').send(
      `<!doctype html><meta charset="utf-8"><title>Error</title>` +
        `<body style="font:16px system-ui;padding:2rem;max-width:700px;margin:auto">` +
        `<h1>Algo falló en esta página</h1>` +
        `<p>Revisa la terminal donde corre <code>npm run start:dev</code>: ahí está el detalle completo.</p>` +
        `<pre style="white-space:pre-wrap;background:#f3f3f3;padding:1rem;border-radius:8px">${escape(
          String(err?.message ?? ex),
        )}</pre>` +
        `<p><a href="/inicio">Volver</a></p></body>`,
    );
  }
}
