import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EmailServicePort } from '../../../../common/email/ports/email-service.port';
import { CustomError } from '../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../common/errors/error-code-enum';
import { VerificationTokenPurposeEnum } from '../../../verification-token/domain/enums/verification-token-purpose.enum';

interface EmailTemplateCopy {
  subject: string;
  heading: string;
  intro: string;
  ctaLabel: string;
  footerNote: string;
}

const DEFAULT_TTL_MINUTES_BY_PURPOSE: Record<VerificationTokenPurposeEnum, number> = {
  [VerificationTokenPurposeEnum.EMAIL_VERIFICATION]: 1440,
  [VerificationTokenPurposeEnum.PASSWORD_RESET]: 15,
};

const EMAIL_TEMPLATES_BY_PURPOSE: Record<VerificationTokenPurposeEnum, EmailTemplateCopy> = {
  [VerificationTokenPurposeEnum.EMAIL_VERIFICATION]: {
    subject: 'Verifica tu cuenta de Chiave',
    heading: '¡Bienvenido a Chiave!',
    intro: 'Para verificar tu correo electrónico, haz clic en el siguiente enlace:',
    ctaLabel: 'Verificar mi correo',
    footerNote: 'Si no creaste esta cuenta, puedes ignorar este mensaje.',
  },
  [VerificationTokenPurposeEnum.PASSWORD_RESET]: {
    subject: 'Restablece tu contraseña de Chiave',
    heading: 'Solicitud de cambio de contraseña',
    intro:
      'Recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente enlace:',
    ctaLabel: 'Restablecer contraseña',
    footerNote: 'Si no solicitaste este cambio, puedes ignorar este mensaje.',
  },
};

@Injectable()
export class ResendEmailAdapter implements EmailServicePort {
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');

    if (!apiKey) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    this.resend = new Resend(apiKey);
  }

  async sendVerificationEmail(params: {
    to: string;
    name: string;
    token: string;
    userId: number;
    purpose: VerificationTokenPurposeEnum;
    copy?: Partial<EmailTemplateCopy>;
  }): Promise<void> {
    const from = this.configService.get<string>('RESEND_FROM_EMAIL');

    if (!from) {
      throw new CustomError({
        code: ErrorCodeEnum.internal_server_error,
        message: 'RESEND_FROM_EMAIL is not configured',
      });
    }

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    const baseTemplate = EMAIL_TEMPLATES_BY_PURPOSE[params.purpose];
    if (!baseTemplate) {
      throw new CustomError({
        code: ErrorCodeEnum.validation_error,
        message: `Unsupported verification token purpose: ${params.purpose}`,
      });
    }

    const template: EmailTemplateCopy = {
      ...baseTemplate,
      ...params.copy,
    };

    const envTtl = Number(this.configService.get<number>('VERIFICATION_TOKEN_TTL_MINUTES'));
    const ttlMinutes =
      Number.isFinite(envTtl) && envTtl > 0
        ? envTtl
        : DEFAULT_TTL_MINUTES_BY_PURPOSE[params.purpose];

    const verificationUrl =
      `${frontendUrl}/auth/verify-email` +
      `?userId=${encodeURIComponent(params.userId)}` +
      `&token=${encodeURIComponent(params.token)}` +
      `&purpose=${encodeURIComponent(params.purpose)}`;

    const safeName = this.escapeHtml(params.name);
    const safeHeading = this.escapeHtml(template.heading);
    const safeIntro = this.escapeHtml(template.intro);
    const safeCtaLabel = this.escapeHtml(template.ctaLabel);
    const safeFooterNote = this.escapeHtml(template.footerNote);
    const safeUrl = this.escapeHtml(verificationUrl);

    const result = await this.resend.emails.send({
      from,
      to: params.to,
      subject: template.subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
          <h1>${safeHeading}</h1>
          <p>Hola ${safeName},</p>
          <p>${safeIntro}</p>
          <p>
            <a href="${safeUrl}">
              ${safeCtaLabel}
            </a>
          </p>
          <p>Este enlace caduca en ${ttlMinutes} minutos.</p>
          <p>${safeFooterNote}</p>
        </div>
      `,
      text: [
        `Hola ${params.name},`,
        template.intro,
        verificationUrl,
        `Este enlace caduca en ${ttlMinutes} minutos.`,
        template.footerNote,
      ].join('\n\n'),
    });

    if (result.error) {
      throw new Error(`No se pudo enviar el correo de verificación: ${result.error.message}`);
    }
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }
}
