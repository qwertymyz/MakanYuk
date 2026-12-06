import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  UseGuards,
  Param,
  ParseIntPipe,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

import { AuthGuard } from '@nestjs/passport';
import { Roles } from './decorators/roles.decorators';
import { RolesGuard } from './guard/roles.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // REGISTER PUBLIK (CUSTOMER ONLY)
  @Post('register')
  register(@Body() data: RegisterDto) {
    return this.authService.register(data);
  }

  // CREATE USER - ADMIN ONLY (Bisa buat ADMIN / CUSTOMER)
  @Post('users')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  createUserByAdmin(@Body() data: RegisterDto) {
    return this.authService.createUserByAdmin(data);
  }

  // LOGIN
  @Post('login')
  login(@Body() data: LoginDto) {
    return this.authService.login(data);
  }

  // GET ALL PROFILE - ADMIN ONLY
  @Get('profiles')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  getAllProfile() {
    return this.authService.getAllProfile();
  }

  // GET PROFILE BERDASARKAN ID - ADMIN ONLY
  @Get('profile/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.authService.getProfile(id);
  }

  // EDIT PROFILE - ADMIN ONLY
  @Patch('profile/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  updateProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(id, data);
  }

  // DELETE PROFILE - ADMIN ONLY
  @Delete('profile/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  deleteProfile(@Param('id', ParseIntPipe) id: number) {
    return this.authService.deleteProfile(id);
  }
}