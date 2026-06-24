import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
  } from 'typeorm';
  import { Doctor } from '../../doctor/entities/doctor.entity';
  
  @Entity('patients')
  export class Patient {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ unique: true })
    phoneNumber: string;
  
    @Column()
    patientName: string;
  
    @Column({ nullable: true })
    reasonForVisit: string;
  
    @Column()
    doctorId: number;
  
    @ManyToOne(() => Doctor, (doctor) => doctor.patients)
    @JoinColumn({ name: 'doctorId' })
    doctor: Doctor;
  }