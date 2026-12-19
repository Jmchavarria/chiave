import { IsEnum, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';
import { VerificationTokenPurposeEnum } from '../../../../verification-token/domain/enums/verification-token-purpose.enum';

export class VerifyEmailHttpDto {
  @IsInt()
  @Min(1)
  userId: number;

  @IsString()
  @IsNotEmpty()
  token: string;

  @IsEnum(VerificationTokenPurposeEnum)
  purpose: VerificationTokenPurposeEnum;
}
