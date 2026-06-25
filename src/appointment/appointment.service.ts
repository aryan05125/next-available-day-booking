import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Raw } from 'typeorm';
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

  async getTodayAvailability(doctorId: number) {
    const doctor = await this.doctorRepository.findOne({
      where: { id: doctorId },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const todayDate = new Date();
    const today = todayDate.toLocaleDateString('en-US', {
      weekday: 'long',
    }).toUpperCase();

    const isWorkingToday = doctor.availableDays.includes(today);

    // 🚀 Advanced Industry-Level Logic
    const getAdvancedNextAvailable = async (startDate: Date) => {
      let nextDate = new Date(startDate);
      
      for (let i = 1; i <= 30; i++) {
        nextDate.setDate(nextDate.getDate() + 1);
        const dayName = nextDate.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
        
        if (doctor.availableDays.includes(dayName) && !doctor.weeklyOff.includes(dayName)) {
          const dateString = nextDate.toISOString().split('T')[0];

          // ✅ Fix 1: TypeORM/Postgres date string comparison માટે Raw Query નો ઉપયોગ કર્યો
          const bookedCount = await this.appointmentRepository.count({
            where: {
              doctor: { id: doctor.id },
              appointmentDate: Raw((alias) => `TO_CHAR(${alias}, 'YYYY-MM-DD') = :date`, { date: dateString }),
            },
          });

          if (bookedCount < doctor.totalSlots) {
            // ✅ Fix 2: Your requested perfect formatting logic
            let firstSlot = doctor.startTime;
            const current = new Date(`2000-01-01T${doctor.startTime}:00`);
            firstSlot = current.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

            return {
              nextAvailableDate: dateString,
              nextAvailableSlot: firstSlot,
            };
          }
        }
      }
      return {
        nextAvailableDate: 'No upcoming working days scheduled in next 30 days',
        nextAvailableSlot: 'N/A',
      };
    };

    if (!isWorkingToday) {
      const nextData = await getAdvancedNextAvailable(todayDate);
      return {
        available: false,
        message: 'Doctor is not available today',
        ...nextData,
      };
    }

    if (doctor.availableSlots <= 0) {
      const nextData = await getAdvancedNextAvailable(todayDate);
      return {
        available: false,
        message: 'No slots available today',
        ...nextData,
      };
    }

    const slots: string[] = [];
    let current = new Date(`2000-01-01T${doctor.startTime}:00`);
    const end = new Date(`2000-01-01T${doctor.endTime}:00`);

    while (current < end) {
      slots.push(
        current.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      );
      current.setMinutes(current.getMinutes() + doctor.slotDuration);
    }

    return {
      available: true,
      doctorId: doctor.id,
      doctorName: doctor.name,
      today,
      availableSlots: doctor.availableSlots,
      slots,
      canBook: true,
    };
  }

  async bookAppointment(doctorId: number, patientId: number, slotTime: string, appointmentDate: Date) {
    const doctor = await this.doctorRepository.findOne({ where: { id: doctorId } });
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const patient = await this.patientRepository.findOne({ where: { id: patientId } });
    if (!patient) {
      throw new NotFoundException('Patient not found');
    }

    const dayOfWeek = new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
    }).toUpperCase();

    const isWorking = doctor.availableDays.includes(dayOfWeek);
    if (!isWorking) {
      throw new BadRequestException(`Doctor is not available on ${dayOfWeek}`);
    }

    if (doctor.availableSlots <= 0) {
      throw new BadRequestException('No slots available for this doctor today');
    }

    const validSlots: string[] = [];
    let current = new Date(`2000-01-01T${doctor.startTime}:00`);
    const end = new Date(`2000-01-01T${doctor.endTime}:00`);

    while (current < end) {
      validSlots.push(
        current.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      );
      current.setMinutes(current.getMinutes() + doctor.slotDuration);
    }

    if (!validSlots.includes(slotTime)) {
      throw new BadRequestException('Invalid slot time for this doctor');
    }

    const existingAppointment = await this.appointmentRepository.findOne({
      where: {
        doctor: { id: doctorId },
        appointmentDate: appointmentDate,
        appointmentTime: slotTime,
      },
    });

    if (existingAppointment) {
      throw new ConflictException('This slot is already booked by another patient');
    }

    const patientConflict = await this.appointmentRepository.findOne({
      where: {
        patient: { id: patientId },
        appointmentDate: appointmentDate,
        appointmentTime: slotTime,
      },
    });

    if (patientConflict) {
      throw new ConflictException('You already have another appointment at the same time');
    }

    const appointment = this.appointmentRepository.create({
      doctor,
      patient,
      doctorId,
      patientId,
      appointmentDate,
      appointmentTime: slotTime,
      status: 'CONFIRMED',
    });

    const savedAppointment = await this.appointmentRepository.save(appointment);

    doctor.bookedSlots += 1;
    doctor.availableSlots -= 1;
    await this.doctorRepository.save(doctor);

    return {
      message: 'Appointment successfully booked!',
      appointment: savedAppointment,
    };
  }
}