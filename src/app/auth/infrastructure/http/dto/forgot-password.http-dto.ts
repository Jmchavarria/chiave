import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgotPasswordHttpDto {
  @IsNotEmpty()
  @IsEmail()
  email: string;
}
