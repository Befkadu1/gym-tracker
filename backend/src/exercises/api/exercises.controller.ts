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
import { CreateExerciseUseCase } from '../application/create-exercise.use-case';
import { DeleteExerciseUseCase } from '../application/delete-exercise.use-case';
import { GetExerciseUseCase } from '../application/get-exercise.use-case';
import { ListExercisesUseCase } from '../application/list-exercises.use-case';
import { UpdateExerciseUseCase } from '../application/update-exercise.use-case';
import type { Exercise, ExerciseFields } from '../domain/exercise';
import { ExerciseIdParamDto } from './dto/exercise-id-param.dto';
import { ExerciseInputDto } from './dto/exercise-input.dto';

/** Only the response method this controller needs, so the file does not depend on Express typings. */
interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

@Controller('exercises')
export class ExercisesController {
  constructor(
    private readonly createExercise: CreateExerciseUseCase,
    private readonly listExercises: ListExercisesUseCase,
    private readonly getExercise: GetExerciseUseCase,
    private readonly updateExercise: UpdateExerciseUseCase,
    private readonly deleteExercise: DeleteExerciseUseCase,
  ) {}

  /**
   * passthrough keeps Nest in charge of the body and status, while this method sets the Location header.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: ExerciseInputDto,
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<Exercise> {
    const exercise = await this.createExercise.execute(toExerciseFields(dto));
    response.setHeader('Location', `/exercises/${exercise.id}`);
    return exercise;
  }

  @Get()
  async list(): Promise<{ items: Exercise[] }> {
    return { items: await this.listExercises.execute() };
  }

  @Get(':id')
  async get(@Param() params: ExerciseIdParamDto): Promise<Exercise> {
    return this.getExercise.execute(params.id);
  }

  /** PUT replaces every field. The body has the same rules as POST. */
  @Put(':id')
  async update(@Param() params: ExerciseIdParamDto, @Body() dto: ExerciseInputDto): Promise<Exercise> {
    return this.updateExercise.execute(params.id, toExerciseFields(dto));
  }

  /** 204 with no body on success. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param() params: ExerciseIdParamDto): Promise<void> {
    await this.deleteExercise.execute(params.id);
  }
}

/** Copies the body fields into the shape the use cases take. A missing description is stored as null. */
function toExerciseFields(dto: ExerciseInputDto): ExerciseFields {
  return {
    name: dto.name,
    muscleGroup: dto.muscleGroup,
    equipment: dto.equipment,
    description: dto.description ?? null,
  };
}
