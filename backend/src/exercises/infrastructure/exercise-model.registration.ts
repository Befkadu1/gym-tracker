import { Injectable, OnModuleInit } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { ExerciseModel } from './exercise.model';

/**
 * The shared connection has autoLoadModels turned off, so Sequelize does not discover models.
 * SequelizeModule.forFeature only provides the @InjectModel token and does not register the model.
 * This provider registers the exercise model on the shared connection when the module starts.
 * Each feature module registers its own models this way, so DatabaseModule does not import them.
 */
@Injectable()
export class ExerciseModelRegistration implements OnModuleInit {
  constructor(private readonly sequelize: Sequelize) {}

  onModuleInit(): void {
    this.sequelize.addModels([ExerciseModel]);
  }
}
