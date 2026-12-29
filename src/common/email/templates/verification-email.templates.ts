import { VerificationTokenPurposeEnum } from '../../../app/verification-token/domain/enums/verification-token-purpose.enum';

export interface EmailTemplateCopy {
  subject: string;
  heading: string;
  intro: string;
  ctaLabel: string;
  footerNote: string;
}

export const DEFAULT_TTL_MINUTES_BY_PURPOSE: Record<VerificationTokenPurposeEnum, number> = {
  [VerificationTokenPurposeEnum.EMAIL_VERIFICATION]: 1440,
  [VerificationTokenPurposeEnum.PASSWORD_RESET]: 15,
};

export const EMAIL_TEMPLATES_BY_PURPOSE: Record<VerificationTokenPurposeEnum, EmailTemplateCopy> = {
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
