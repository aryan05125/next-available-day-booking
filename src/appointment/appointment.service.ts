import {
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { InjectRepository } from '@nestjs/typeorm';
  import { Repository } from 'typeorm';
  
  import { Appointment } from './entities/appointment.entity';
  import { Doctor } from '../doctor/entities/doctor.entity';
  import { Patient } from '../patient/entities/patient.entity';
  
  @Injectable()
  export class AppointmentService {
    constructor(
      @InjectRepository(Appointment)
      private readonly appointmentRepository: Repository<Appointment>,
  
      @InjectRepository(Doctor)
      private readonly doctorRepository: Repository<Doctor>,
  
      @InjectRepository(Patient)
      private readonly patientRepository: Repository<Patient>,
    ) {}
  
    async getDoctorAvailability(doctorId: number) {
      const doctor = await this.doctorRepository.findOne({
        where: { id: doctorId },
      });
  
      if (!doctor) {
        throw new NotFoundException('Doctor not found');
      }
  
      return {
        doctorId: doctor.id,
        doctorName: doctor.name,
        specialization: doctor.specialization,
  
        availability: {
          availableDays: doctor.availableDays,
          weeklyOff: doctor.weeklyOff,
        },
  
        todaySchedule: {
          startTime: doctor.startTime,
          endTime: doctor.endTime,
          slotDuration: doctor.slotDuration,
        },
  
        slots: {
          totalSlots: doctor.totalSlots,
          bookedSlots: doctor.bookedSlots,
          availableSlots: doctor.availableSlots,
        },
      };
    }
  }