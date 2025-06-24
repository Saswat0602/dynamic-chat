export class CreateGroupConversationDto {
  name: string;
  memberIds: number[]; // includes creator
  icon?: string;
  description?: string;
} 