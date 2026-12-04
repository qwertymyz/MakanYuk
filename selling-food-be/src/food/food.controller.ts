import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { FoodService } from './food.service';
import { CreateFoodDto } from './dto/create-food.dto';
import { UpdateFoodDto } from './dto/update-food.dto';
import { Roles } from '../auth/decorators/roles.decorators';
import { RolesGuard } from '../auth/guard/roles.guard';

@Controller('foods')
export class FoodController {
  constructor(private foodService: FoodService) {}

  // CREATE - ADMIN ONLY
  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  create(@Body() data: CreateFoodDto) {
    return this.foodService.create(data);
  }

  // GET ALL - PUBLIC
  // ?categoryId=1&available=true
  @Get()
  findAll(
    @Query('categoryId', new ParseIntPipe({ optional: true }))
    categoryId?: number,
    @Query('available') available?: string,
  ) {
    return this.foodService.findAll(
      categoryId,
      available !== undefined ? available === 'true' : undefined,
    );
  }

  // GET BY ID - PUBLIC
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.foodService.findOne(id);
  }

  // UPDATE - ADMIN ONLY
  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateFoodDto,
  ) {
    return this.foodService.update(id, data);
  }

  // TOGGLE AVAILABILITY - ADMIN ONLY
  @Patch(':id/toggle')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  toggleAvailability(@Param('id', ParseIntPipe) id: number) {
    return this.foodService.toggleAvailability(id);
  }

  // DELETE - ADMIN ONLY
  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.foodService.remove(id);
  }
}
