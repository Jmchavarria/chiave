import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EmailServicePort } from '../../../../common/email/ports/email-service.port';
import {
  EmailTemplateCopy,
  EMAIL_TEMPLATES_BY_PURPOSE,
  DEFAULT_TTL_MINUTES_BY_PURPOSE,
} from '../../../../common/email/templates/verification-email.templates';
import { CustomError } from '../../../../common/errors/custom.error';
import { ErrorCodeEnum } from '../../../../common/errors/error-code-enum';
import { VerificationTokenPurposeEnum } from '../../../verification-token/domain/enums/verification-token-purpose.enum';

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

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL').replace(/\/+$/, '');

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

    const rawEnvTtl = this.configService.get<string>('VERIFICATION_TOKEN_TTL_MINUTES');
    const envTtl = Number(rawEnvTtl);
    const ttlMinutes =
      rawEnvTtl !== undefined && Number.isFinite(envTtl) && envTtl > 0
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
        <div style="background-color:#f4f6f8;padding:32px 16px;font-family:Arial,sans-serif;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
            <div style="background-color:#2563eb;padding:16px 24px;color:#ffffff;">
              <strong style="font-size:14px;letter-spacing:0.5px;">CHIAVE</strong>
            </div>
            <div style="padding:24px;color:#1f2937;">
              <h1 style="margin:0 0 12px;font-size:20px;color:#111827;">${safeHeading}</h1>
              <p style="margin:0 0 12px;line-height:1.5;">Hola ${safeName},</p>
              <p style="margin:0 0 20px;line-height:1.5;color:#4b5563;">${safeIntro}</p>
              <p style="margin:0 0 20px;">
                <a
                  href="${safeUrl}"
                  style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold;"
                >
                  ${safeCtaLabel}
                </a>
              </p>
              <p style="margin:0 0 12px;font-size:13px;color:#6b7280;">
                Este enlace caduca en ${ttlMinutes} minutos.
              </p>
              <p style="margin:0;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:14px;">
                ${safeFooterNote}
              </p>
            </div>
          </div>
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
