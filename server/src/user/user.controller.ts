import { Controller, Get, Param, UseGuards, Put, Body, Patch, Request } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getUser(@Param('id') id: string) {
    return this.userService.findById(Number(id));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMe(@Request() req, @Body() updateUserDto: UpdateUserDto) {
    // Prevent email update
    console.log("objects in updateUserDto:", updateUserDto);
    if ('email' in updateUserDto) delete updateUserDto.email;
    if ('fcmToken' in updateUserDto) delete updateUserDto.fcmToken;
    console.log('Received updateUserDto:', updateUserDto);
    const result = await this.userService.updateUser(req.user.id, updateUserDto);
    console.log('Update result:', result);
    return result;
  }
}
