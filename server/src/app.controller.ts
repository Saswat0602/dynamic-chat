import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import axios from 'axios';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('google')
  async callGoogle(): Promise<string> {
    try {
      const response = await axios.get('https://www.google.com');
      return `Status: ${response.status} - Successfully fetched Google homepage`;
    } catch (error) {
      console.error('Error fetching Google:', error.message);
      return 'Failed to fetch Google';
    }
  }

  @Get('health')
  health(): { status: string; uptime: number; timestamp: number } {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: Date.now(),
    };
  }
}
