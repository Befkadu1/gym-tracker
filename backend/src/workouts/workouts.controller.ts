import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { WorkoutInputDto } from './dto/workout-input.dto';
import { WorkoutsService } from './workouts.service';
import type { WorkoutFields, Workout } from './workouts.types';

/**
 * HTTP only: reads the body, calls the service and returns the response. Rules live in the DTO and the service.
 * A Location header is not set yet, because there is no GET /workouts/:id until M2(c).
 */
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: WorkoutInputDto): Promise<Workout> {
    return this.workouts.create(toWorkoutFields(dto));
  }

  @Get()
  async list(): Promise<{ items: Workout[] }> {
    return { items: await this.workouts.list() };
  }
}

/** Copies the body fields into the shape the service takes. A missing notes value is stored as null. */
function toWorkoutFields(dto: WorkoutInputDto): WorkoutFields {
  return {
    performedOn: dto.performedOn,
    name: dto.name ?? null,
    notes: dto.notes ?? null,
  };
}
