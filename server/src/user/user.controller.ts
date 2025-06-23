import { Controller, Get, Param, UseGuards, Put, Body, Patch, Request, Query } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Get('search')
  async searchUsers(
    @Query('q') q: string,
    @Query('skip') skip: string,
    @Query('take') take: string,
    @Request() req
  ) {
    if (!q) return [];
    const skipNum = parseInt(skip, 10) || 0;
    const takeNum = parseInt(take, 10) || 20;
    return this.userService.searchUsers(q, req.user.id, skipNum, takeNum);
  }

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
