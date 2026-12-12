import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { ExerciseIdParamDto } from './dto/exercise-id-param.dto';
import { ExerciseInputDto } from './dto/exercise-input.dto';
import type { Exercise, ExerciseFields } from './exercise.types';
import { ExercisesService } from './exercises.service';

/** Only the response method this controller needs, so the file does not depend on Express typings. */
interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  /**
   * passthrough keeps Nest in charge of the body and status, while this method sets the Location header.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: ExerciseInputDto,
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<Exercise> {
    const exercise = await this.exercises.create(toExerciseFields(dto));
    response.setHeader('Location', `/exercises/${exercise.id}`);
    return exercise;
  }

  @Get()
  async list(): Promise<{ items: Exercise[] }> {
    return { items: await this.exercises.list() };
  }

  @Get(':id')
  async get(@Param() params: ExerciseIdParamDto): Promise<Exercise> {
    return this.exercises.get(params.id);
  }

  /** PUT replaces every field. The body has the same rules as POST. */
  @Put(':id')
  async update(@Param() params: ExerciseIdParamDto, @Body() dto: ExerciseInputDto): Promise<Exercise> {
    return this.exercises.update(params.id, toExerciseFields(dto));
  }

  /** 204 with no body on success. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param() params: ExerciseIdParamDto): Promise<void> {
    await this.exercises.delete(params.id);
  }
}

/** Copies the body fields into the shape the service takes. A missing description is stored as null. */
function toExerciseFields(dto: ExerciseInputDto): ExerciseFields {
  return {
    name: dto.name,
    muscleGroup: dto.muscleGroup,
    equipment: dto.equipment,
    description: dto.description ?? null,
  };
}
