import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';

import { Patient } from '../../patient/entities/patient.entity';
import { Appointment } from '../../appointment/entities/appointment.entity';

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

   @Column({ default: 0 })
  totalSlots: number;

   @Column({ default: 0 })
  bookedSlots: number;

   @Column({ default: 0 })
  availableSlots: number;

  @Column({ default: false })
  isManualCapacity: boolean;

  @Column({ nullable: true })
  manualCapacity: number;

   @OneToMany(
    () => Patient,
    (patient) => patient.doctor,
  )
  patients: Patient[];

   @OneToMany(
    () => Appointment,
    (appointment) => appointment.doctor,
  )
  appointments: Appointment[];
}