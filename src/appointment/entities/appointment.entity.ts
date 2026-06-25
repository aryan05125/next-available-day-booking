import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
  } from 'typeorm';
  
  import { Doctor } from '../../doctor/entities/doctor.entity';
  import { Patient } from '../../patient/entities/patient.entity';
  
  @Entity('appointments')
  export class Appointment {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column()
    doctorId: number;
  
    @Column()
    patientId: number;
  
    @ManyToOne(() => Doctor, (doctor) => doctor.appointments, {
      onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'doctorId' })
    doctor: Doctor;
  
    @ManyToOne(() => Patient, (patient) => patient.appointments, {
      onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'patientId' })
    patient: Patient;
  
    @Column({
      type: 'date',
    })
    appointmentDate: string;
  
    @Column({
      type: 'time',
    })
    appointmentTime: string;
  
    @Column({
      default: 'BOOKED',
    })
    status: string;
  
    @CreateDateColumn()
    createdAt: Date;
  
    @UpdateDateColumn()
    updatedAt: Date;
  }