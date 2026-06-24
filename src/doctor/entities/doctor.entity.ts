import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('doctors')
export class Doctor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  specialization: string;

  @Column('simple-array')
  availableDays: string[];

  @Column('simple-array')
  weeklyOff: string[];

 
  @Column()
  startTime: string;

  @Column()
  endTime: string;

  @Column()
  slotDuration: number;
}