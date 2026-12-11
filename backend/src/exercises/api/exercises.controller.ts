import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { CreateExerciseUseCase } from '../application/create-exercise.use-case';
import { ListExercisesUseCase } from '../application/list-exercises.use-case';
import type { Exercise } from '../domain/exercise';
import { CreateExerciseDto } from './dto/create-exercise.dto';

/** Only the response method this controller needs, so the file does not depend on Express typings. */
interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

@Controller('exercises')
export class ExercisesController {
  constructor(
    private readonly createExercise: CreateExerciseUseCase,
    private readonly listExercises: ListExercisesUseCase,
  ) {}

  /**
   * passthrough keeps Nest in charge of the body and status, while this method sets the Location header.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateExerciseDto,
    @Res({ passthrough: true }) response: HeaderResponse,
  ): Promise<Exercise> {
    const exercise = await this.createExercise.execute({
      name: dto.name,
      muscleGroup: dto.muscleGroup,
      equipment: dto.equipment,
      description: dto.description ?? null,
    });
    response.setHeader('Location', `/exercises/${exercise.id}`);
    return exercise;
  }

  @Get()
  async list(): Promise<{ items: Exercise[] }> {
    return { items: await this.listExercises.execute() };
  }
}
