import { Injectable, Module, type OnModuleInit } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ExercisesController } from './exercises.controller';
import { ExerciseModel } from './exercise.model';
import { ExercisesService } from './exercises.service';

/**
 * The shared connection has autoLoadModels turned off, so Sequelize does not discover models.
 * SequelizeModule.forFeature only provides the @InjectModel token and does not register the model.
 * This provider registers the exercise model on the shared connection when the module starts.
 */
@Injectable()
class ExerciseModelRegistration implements OnModuleInit {
  constructor(private readonly sequelize: Sequelize) {}

  onModuleInit(): void {
    this.sequelize.addModels([ExerciseModel]);
  }
}

@Module({
  // forFeature provides the @InjectModel token. ExerciseModelRegistration adds the model to the connection.
  imports: [SequelizeModule.forFeature([ExerciseModel])],
  controllers: [ExercisesController],
  providers: [ExerciseModelRegistration, ExercisesService],
})
export class ExercisesModule {}
