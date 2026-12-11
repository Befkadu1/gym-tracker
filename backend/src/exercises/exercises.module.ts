import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CreateExerciseUseCase } from './application/create-exercise.use-case';
import { DeleteExerciseUseCase } from './application/delete-exercise.use-case';
import { EXERCISE_REPOSITORY } from './application/exercise-repository';
import { GetExerciseUseCase } from './application/get-exercise.use-case';
import { ListExercisesUseCase } from './application/list-exercises.use-case';
import { UpdateExerciseUseCase } from './application/update-exercise.use-case';
import { ExercisesController } from './api/exercises.controller';
import { ExerciseModel } from './infrastructure/exercise.model';
import { ExerciseModelRegistration } from './infrastructure/exercise-model.registration';
import { SequelizeExerciseRepository } from './infrastructure/sequelize-exercise.repository';

@Module({
  // forFeature provides the @InjectModel token. ExerciseModelRegistration adds the model to the connection.
  imports: [SequelizeModule.forFeature([ExerciseModel])],
  controllers: [ExercisesController],
  providers: [
    ExerciseModelRegistration,
    CreateExerciseUseCase,
    ListExercisesUseCase,
    GetExerciseUseCase,
    UpdateExerciseUseCase,
    DeleteExerciseUseCase,
    // The use cases depend on the port token. This line decides which implementation is used.
    { provide: EXERCISE_REPOSITORY, useClass: SequelizeExerciseRepository },
  ],
})
export class ExercisesModule {}
