import { IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePersonalConversationDto {
  @Type(() => Number)
  @IsNumber()
  targetUserId: number;
} 