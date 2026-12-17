import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { MailerService } from '@nestjs-modules/mailer';

import { PrismaService } from '../prisma/prisma.service';
import { CategoryType, Role } from '@prisma/client';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  getLogoCidAttachment,
  getWelcomeEmailHtml,
  getVerificationSuccessHtml,
  getVerificationErrorHtml,
} from './email-templates';

const BCRYPT_SALT_ROUNDS = 10;

/**
 * Cores seguras para o avatar do usuário.
 */
const AVATAR_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#f43f5e',
];

/**
 * Payload do JWT — ARCHITECTURE §5.1.
 */
export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
  familyAccountId: string;
  isGlobalAdmin?: boolean;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  initials: string;
  avatarColor: string;
  familyAccountId: string;
  familyName?: string;
  isEmailVerified: boolean;
  isGlobalAdmin?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function pickAvatarColor(excludeColors: string[]): string {
  const available = AVATAR_COLORS.filter((c) => !excludeColors.includes(c));
  const pool = available.length > 0 ? available : AVATAR_COLORS;
  return pool[Math.floor(Math.random() * pool.length)];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailerService: MailerService,
  ) {}

  /**
   * Cria uma nova FamilyAccount + primeiro usuário (ADMIN).
   * RN-02: exige CPF do titular, único.
   */
  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.toLowerCase().trim();

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('E-mail já cadastrado.');
    }

    const existingFamily = await this.prisma.familyAccount.findUnique({
      where: { ownerCpf: dto.ownerCpf },
      select: { id: true },
    });

    if (existingFamily) {
      throw new ConflictException('CPF já cadastrado.');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const initials = getInitials(dto.name);
    const avatarColor = pickAvatarColor([]);

    const verifyToken = crypto.randomBytes(32).toString('hex');
    const trialDaysRaw = Number(process.env.TRIAL_DAYS);
    const trialDays =
      Number.isFinite(trialDaysRaw) && trialDaysRaw > 0
        ? Math.floor(trialDaysRaw)
        : 15;
    const trialEndsAt = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);

    const result = await this.prisma.$transaction(async (tx) => {
      const family = await tx.familyAccount.create({
        data: {
          name: dto.familyName.trim(),
          ownerCpf: dto.ownerCpf,
          trialEndsAt,
        },
      });

      // Categorias padrão de despesas e receitas
      await tx.category.createMany({
        data: [
          { name: 'Moradia', color: '#3b82f6', icon: 'Home', type: CategoryType.EXPENSE, familyAccountId: family.id },
          { name: 'Alimentação', color: '#f59e0b', icon: 'ShoppingCart', type: CategoryType.EXPENSE, familyAccountId: family.id },
          { name: 'Transporte', color: '#10b981', icon: 'CarFront', type: CategoryType.EXPENSE, familyAccountId: family.id },
          { name: 'Salário', color: '#10b981', icon: 'Briefcase', type: CategoryType.INCOME, familyAccountId: family.id },
          { name: 'Renda Extra', color: '#06b6d4', icon: 'Sparkles', type: CategoryType.INCOME, familyAccountId: family.id },
          { name: 'Outros Ganhos', color: '#84cc16', icon: 'Wallet', type: CategoryType.INCOME, familyAccountId: family.id },
        ],
      });

      const user = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email,
          whatsapp: dto.whatsapp,
          passwordHash,
          role: Role.ADMIN,
          initials,
          avatarColor,
          familyAccountId: family.id,
          verifyToken,
        },
      });

      return user;
    });

    const frontendUrl = this.getFrontendUrl();
    const backendUrl = this.getBackendUrl();
    const verifyLink = `${backendUrl}/api/v1/auth/verify?token=${verifyToken}`;
    const emailHtml = getWelcomeEmailHtml(dto.name.trim(), verifyLink, frontendUrl);
    
    await this.mailerService.sendMail({
      to: email,
      subject: 'Bem-vindo ao PROSPERAKS! Confirme seu e-mail.',
      html: emailHtml,
      attachments: [getLogoCidAttachment()],
    }).catch((err) => console.error('Erro ao enviar e-mail de boas vindas:', err));

    return this.buildAuthResponse({
      ...result,
      familyName: dto.familyName.trim(),
    });
  }

  private getFrontendUrl(): string {
    if (process.env.FRONTEND_URL) {
      return process.env.FRONTEND_URL.trim().replace(/\/$/, '');
    }
    return process.env.NODE_ENV === 'production'
      ? 'https://prosperaks.com.br'
      : 'http://localhost:5173';
  }

  private getBackendUrl(): string {
    if (process.env.BACKEND_URL) {
      return process.env.BACKEND_URL.trim().replace(/\/$/, '');
    }
    return process.env.NODE_ENV === 'production'
      ? 'https://api.prosperaks.com.br'
      : 'http://localhost:3000';
  }

  private readonly resendCooldowns = new Map<string, number>();

  /**
   * Reenvia o e-mail de confirmação para o usuário autenticado, respeitando
   * cooldown de 60 segundos por usuário para evitar abuso de SMTP.
   */
  async resendVerificationEmail(userId: string): Promise<{ message: string; cooldownSeconds: number }> {
    const COOLDOWN_MS = 60 * 1000;
    const now = Date.now();
    const lastSentAt = this.resendCooldowns.get(userId) ?? 0;
    const elapsed = now - lastSentAt;

    if (elapsed < COOLDOWN_MS) {
      const remaining = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      return {
        message: `Aguarde ${remaining}s antes de solicitar um novo reenvio.`,
        cooldownSeconds: remaining,
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    if (user.isEmailVerified) {
      return {
        message: 'Seu e-mail já está confirmado! Faça login novamente para atualizar a sessão.',
        cooldownSeconds: 0,
      };
    }

    const verifyToken = user.verifyToken || crypto.randomBytes(32).toString('hex');

    if (!user.verifyToken) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { verifyToken },
      });
    }

    const frontendUrl = this.getFrontendUrl();
    const backendUrl = this.getBackendUrl();
    const verifyLink = `${backendUrl}/api/v1/auth/verify?token=${verifyToken}`;
    const emailHtml = getWelcomeEmailHtml(user.name, verifyLink, frontendUrl);

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Confirme seu e-mail — PROSPERAKS',
      html: emailHtml,
      attachments: [getLogoCidAttachment()],
    });

    this.resendCooldowns.set(userId, now);

    return {
      message: 'Novo link de ativação enviado com sucesso! Verifique sua caixa de entrada e a pasta de Spam.',
      cooldownSeconds: 60,
    };
  }

  async verifyEmail(token: string): Promise<string> {
    const frontendUrl = this.getFrontendUrl();

    if (!token || !token.trim()) {
      return getVerificationErrorHtml(frontendUrl);
    }

    const user = await this.prisma.user.findFirst({
      where: { verifyToken: token },
    });

    if (!user) {
      return getVerificationErrorHtml(frontendUrl);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        verifyToken: null,
      },
    });

    return getVerificationSuccessHtml(frontendUrl);
  }

  /**
   * Autentica um usuário existente.
   */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.toLowerCase().trim();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas.');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Credenciais inválidas.');
    }

    const family =
      typeof this.prisma.familyAccount?.findUnique === 'function'
        ? await this.prisma.familyAccount.findUnique({
            where: { id: user.familyAccountId },
            select: { name: true },
          })
        : null;

    return this.buildAuthResponse({
      ...user,
      familyName: family?.name,
    });
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!user) {
      // Sempre retornar sucesso para não vazar emails existentes
      return { message: 'Se o e-mail existir, um link de recuperação foi enviado.' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date(Date.now() + 1000 * 60 * 60); // 1 hora

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpires },
    });

    const frontendUrl = this.getFrontendUrl();
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Recuperação de Senha — PROSPERAKS',
      attachments: [getLogoCidAttachment()],
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #164654; border-radius: 10px; background-color: #171F26; color: #FFFFFF;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:aksurim-logo" alt="PROSPERAKS — Organize hoje. Prospere sempre!" style="height: 62px; max-width: 100%; width: auto; display: inline-block;" />
          </div>
          <h2 style="color: #FFFFFF; text-align: center;">Olá, ${user.name}</h2>
          <p style="color: #D1D5DB; font-size: 16px; line-height: 1.5; text-align: center;">
            Você solicitou a recuperação de senha da sua conta no <strong>PROSPERAKS</strong>.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #DAF043; color: #0A262E; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 6px; display: inline-block;">
              Criar Nova Senha
            </a>
          </div>
          <p style="color: #9CA3AF; font-size: 14px; text-align: center;">
            Este link é seguro e válido por 1 hora.<br/>
            Se você não solicitou essa alteração, ignore este e-mail.
          </p>
          <hr style="border: none; border-top: 1px solid #164654; margin: 20px 0;" />
          <p style="color: #9CA3AF; font-size: 12px; text-align: center;">
            PROSPERAKS — Organize hoje. Prospere sempre!<br/>
            &copy; ${new Date().getFullYear()} by <a href="https://aksurim.com" style="color: #DAF043; font-weight: bold; text-decoration: none;">Aksurim Software</a>. Marca Registrada.
          </p>
        </div>
      `,
    });

    return { message: 'Se o e-mail existir, um link de recuperação foi enviado.' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: dto.token,
        resetTokenExpires: { gt: new Date() },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_SALT_ROUNDS);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    return { message: 'Senha atualizada com sucesso.' };
  }

  private buildAuthResponse(user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    initials: string;
    avatarColor: string;
    familyAccountId: string;
    familyName?: string;
    isEmailVerified: boolean;
    isGlobalAdmin?: boolean;
  }): AuthResponse {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      familyAccountId: user.familyAccountId,
      isGlobalAdmin: user.isGlobalAdmin,
    };

    const accessToken = this.jwtService.sign(payload);

    const safeUser: SafeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      initials: user.initials,
      avatarColor: user.avatarColor,
      familyAccountId: user.familyAccountId,
      familyName: user.familyName,
      isEmailVerified: user.isEmailVerified,
      isGlobalAdmin: user.isGlobalAdmin,
    };

    return { accessToken, user: safeUser };
  }
}
