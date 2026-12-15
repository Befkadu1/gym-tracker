import { Injectable, Module, type OnModuleInit } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { WorkoutsController } from './workouts.controller';
import { WorkoutModel } from './workouts.model';
import { WorkoutsService } from './workouts.service';

/**
 * The shared connection has autoLoadModels turned off, so the model must be added by hand.
 * Same approach as ExerciseModelRegistration in the exercises module.
 */
@Injectable()
class WorkoutModelRegistration implements OnModuleInit {
  constructor(private readonly sequelize: Sequelize) {}

  onModuleInit(): void {
    this.sequelize.addModels([WorkoutModel]);
  }
}

@Module({
  // forFeature provides the @InjectModel token. WorkoutModelRegistration adds the model to the connection.
  imports: [SequelizeModule.forFeature([WorkoutModel])],
  controllers: [WorkoutsController],
  providers: [WorkoutModelRegistration, WorkoutsService],
})
export class WorkoutsModule {}
