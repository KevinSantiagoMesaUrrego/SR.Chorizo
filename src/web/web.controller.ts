import { Body, Controller, Get, Post, Render, Req, Res, UseFilters, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LoginFormDto } from './web.dto';
import { flash, HOME } from './view.util';
import { ViewExceptionFilter } from './view-exception.filter';

/** Controlador de sesión: raíz, inicio por rol, login y logout (HU01). */
@Controller()
@UseFilters(ViewExceptionFilter)
export class WebController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  raiz(@Res() res: Response) {
    res.redirect('/inicio');
  }

  @Get('inicio')
  @UseGuards(JwtAuthGuard)
  inicio(@Req() req: any, @Res() res: Response) {
    const q = req.query?.err ? `?err=${encodeURIComponent(String(req.query.err))}` : '';
    res.redirect((HOME[req.user.role] ?? '/login') + q);
  }

  @Get('login')
  @Render('login')
  loginForm(@Req() req: any) {
    return flash(req);
  }

  @Post('login')
  async login(@Body() dto: LoginFormDto, @Res() res: Response) {
    const r = await this.auth.login(dto.username, dto.password); // 401 -> el filtro vuelve a /login
    res.cookie('token', r.accessToken, { httpOnly: true, sameSite: 'lax', maxAge: 12 * 3600 * 1000 });
    res.redirect(HOME[r.user.role] ?? '/inicio');
  }

  @Post('logout')
  logout(@Res() res: Response) {
    res.clearCookie('token');
    res.redirect('/login');
  }
}
