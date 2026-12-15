import { literal } from 'sequelize';
import { Column, CreatedAt, DataType, Default, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript';

/**
 * Sequelize mapping for the `workouts` table. The migration creates the table, so this model
 * never creates or alters it (no sync).
 */
@Table({ tableName: 'workouts', underscored: true, timestamps: true })
export class WorkoutModel extends Model {
  // The database generates the id, as in the exercises model.
  @PrimaryKey
  @Default(literal('gen_random_uuid()'))
  @Column(DataType.UUID)
  id!: string;

  /** DATEONLY stores a calendar day with no time zone, so the day never shifts. Read back as 'YYYY-MM-DD'. */
  @Column({ type: DataType.DATEONLY, allowNull: false })
  performedOn!: string;

  /** Optional label for the workout. NULL for workouts without a name, including those created before the column existed. */
  @Column({ type: DataType.STRING(100), allowNull: true })
  name!: string | null;

  @Column({ type: DataType.STRING(1000), allowNull: true })
  notes!: string | null;

  @CreatedAt
  createdAt!: Date;

  @UpdatedAt
  updatedAt!: Date;
}
