import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('match')
  async getMatchedContacts(@Request() req, @Body('phoneNumbers') phoneNumbers: string[]) {
    // phoneNumbers: array of phone numbers from device
    return this.contactsService.findUsersByPhoneNumbers(phoneNumbers, req.user.id);
  }
} 