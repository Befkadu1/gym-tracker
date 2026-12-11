import { literal } from 'sequelize';
import { Column, CreatedAt, DataType, Default, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript';
import type { Equipment } from '../domain/equipment';
import type { MuscleGroup } from '../domain/muscle-group';

/**
 * Sequelize mapping for the `exercises` table. The table itself is created by a migration,
 * so this model never creates or alters it (no sync).
 * `underscored` maps camelCase attributes to snake_case columns (muscleGroup -> muscle_group).
 */
@Table({ tableName: 'exercises', underscored: true, timestamps: true })
export class ExerciseModel extends Model {
  // Sequelize sends NULL for an unset primary key, so the same default as the migration is set here
  // as a SQL expression. The database generates the value, not the application.
  @PrimaryKey
  @Default(literal('gen_random_uuid()'))
  @Column(DataType.UUID)
  id!: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  name!: string;

  @Column({ type: DataType.STRING(32), allowNull: false })
  muscleGroup!: MuscleGroup;

  @Column({ type: DataType.STRING(32), allowNull: false })
  equipment!: Equipment;

  @Column({ type: DataType.STRING(1000), allowNull: true })
  description!: string | null;

  @CreatedAt
  createdAt!: Date;

  @UpdatedAt
  updatedAt!: Date;
}
