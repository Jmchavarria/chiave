import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class DeleteUserHttDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
