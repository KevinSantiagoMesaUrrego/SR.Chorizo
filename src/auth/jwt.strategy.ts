import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

/** Token en cookie HttpOnly "token" (páginas y SSE del navegador), sin depender de cookie-parser. */
const fromCookie = (req: any): string | null => {
  const m = /(?:^|;\s*)token=([^;]+)/.exec(req?.headers?.cookie ?? '');
  return m ? decodeURIComponent(m[1]) : null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(cfg: ConfigService) {
    super({
      // Header Bearer (API/Postman), cookie (vistas) o ?token= (compatibilidad)
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        fromCookie,
        ExtractJwt.fromUrlQueryParameter('token'),
      ]),
      ignoreExpiration: false,
      secretOrKey: cfg.get('JWT_SECRET', 'dev-secret'),
    });
  }

  validate(payload: { sub: string; username: string; nombre: string; role: string }) {
    return { id: payload.sub, username: payload.username, nombre: payload.nombre, role: payload.role };
  }
}
