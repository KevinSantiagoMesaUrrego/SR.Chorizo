import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersService, private readonly jwt: JwtService) {}

  /** HU01: valida usuario/contraseña contra la BD y emite el token del turno. */
  async login(username: string, password: string) {
    const user = await this.users.findByUsername(username);
    const ok = user && user.activo && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) throw new UnauthorizedException('Usuario o contraseña incorrectos');

    const payload = { sub: user.id, username: user.username, nombre: user.nombre, role: user.role };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: { id: user.id, username: user.username, nombre: user.nombre, role: user.role },
    };
  }
}
