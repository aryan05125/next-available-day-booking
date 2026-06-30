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

  // Helper method: Deduct 15 minutes buffer from slot time for reporting time
  private calculateReportingTime(slotTime: string): string {
    const [hours, minutes] = slotTime.split(':').map(Number);
    const date = new Date(`2000-01-01T${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`);
    date.setMinutes(date.getMinutes() - 15);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  // Get live counter statistics using dynamic appointment table calculation
  async getDoctorAvailability(doctorId: number) {
    const doctor = await this.doctorRepository.findOne({
      where: { id: doctorId },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const todayBookingsCount = await this.appointmentRepository.count({
      where: {
        doctor: { id: doctorId },
        appointmentDate: Raw((alias) => `TO_CHAR(${alias}, 'YYYY-MM-DD') = :date`, { date: todayStr }),
      },
    });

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
        bookedSlots: todayBookingsCount, 
        availableSlots: Math.max(0, doctor.totalSlots - todayBookingsCount),
      },
    };
  }

  // Advanced 30 days sequential search logic with Token & Reporting time generation
  private async getAdvancedNextAvailable(doctor: Doctor, startDate: Date) {
    let nextDate = new Date(startDate);
    
    for (let i = 0; i < 30; i++) {
      if (i > 0) {
        nextDate.setDate(nextDate.getDate() + 1);
      }
      
      const dayName = nextDate.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
      
      // Skip weekly offs and non-working days
      if (doctor.availableDays.includes(dayName) && !doctor.weeklyOff.includes(dayName)) {
        const dateString = nextDate.toISOString().split('T')[0];

        const bookedAppointments = await this.appointmentRepository.find({
          where: {
            doctor: { id: doctor.id },
            appointmentDate: Raw((alias) => `TO_CHAR(${alias}, 'YYYY-MM-DD') = :date`, { date: dateString }),
          },
          select: ['appointmentTime'],
        });

        const bookedSlotsCount = bookedAppointments.length;

        if (bookedSlotsCount < doctor.totalSlots) {
          const allSlots: string[] = [];
          let current = new Date(`2000-01-01T${doctor.startTime}:00`);
          const end = new Date(`2000-01-01T${doctor.endTime}:00`);

          while (current < end) {
            allSlots.push(
              current.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              }),
            );
            current.setMinutes(current.getMinutes() + doctor.slotDuration);
          }

          const bookedTimes = bookedAppointments.map(app => app.appointmentTime.substring(0, 5));
          const availableSlots = allSlots.filter(slot => !bookedTimes.includes(slot));

          if (availableSlots.length > 0) {
            const nextSlot = availableSlots[0];
            return {
              nextAvailableAppointmentDay: dateString,
              nextAvailableSlot: nextSlot,
              tokenNumber: bookedSlotsCount + 1, // Token calculation (Booked count + 1)
              reportingTime: this.calculateReportingTime(nextSlot),
              allAvailableSlotsOnThatDay: availableSlots,
            };
          }
        }
      }
    }
    
    return {
      nextAvailableAppointmentDay: 'No upcoming working days with free slots scheduled in next 30 days',
      nextAvailableSlot: 'N/A',
      tokenNumber: null,
      reportingTime: 'N/A',
      allAvailableSlotsOnThatDay: [],
    };
  }

  // Check today's date-wise availability and return structured fallback data if fully booked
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

    // Doctor is not available on this weekday
    if (!isWorkingToday) {
      const nextData = await this.getAdvancedNextAvailable(doctor, todayDate);
      return {
        available: false,
        message: `No appointments available today. Next available appointment is on ${nextData.nextAvailableAppointmentDay}.`,
        nextAvailableAppointmentDay: nextData.nextAvailableAppointmentDay,
        tokenNumber: nextData.tokenNumber,
        reportingTime: nextData.reportingTime,
      };
    }

    const todayStr = todayDate.toISOString().split('T')[0];
    const todayAppointments = await this.appointmentRepository.find({
      where: {
        doctor: { id: doctor.id },
        appointmentDate: Raw((alias) => `TO_CHAR(${alias}, 'YYYY-MM-DD') = :date`, { date: todayStr }),
      },
      select: ['appointmentTime'],
    });

    // Today is fully booked - Return specific payload requested for Task 10
    if (todayAppointments.length >= doctor.totalSlots) {
      const nextData = await this.getAdvancedNextAvailable(doctor, todayDate);
      return {
        available: false,
        message: `No appointments available today. Next available appointment is on ${nextData.nextAvailableAppointmentDay}.`,
        nextAvailableAppointmentDay: nextData.nextAvailableAppointmentDay,
        tokenNumber: nextData.tokenNumber,
        reportingTime: nextData.reportingTime,
      };
    }

    // Generate remaining active slots for today
    const allSlots: string[] = [];
    let current = new Date(`2000-01-01T${doctor.startTime}:00`);
    const end = new Date(`2000-01-01T${doctor.endTime}:00`);

    while (current < end) {
      allSlots.push(
        current.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      );
      current.setMinutes(current.getMinutes() + doctor.slotDuration);
    }

    const bookedTimes = todayAppointments.map(app => app.appointmentTime.substring(0, 5));
    const finalAvailableSlots = allSlots.filter(slot => !bookedTimes.includes(slot));

    return {
      available: true,
      doctorId: doctor.id,
      doctorName: doctor.name,
      today,
      availableSlots: finalAvailableSlots.length,
      slots: finalAvailableSlots,
      canBook: true,
    };
  }

  // Public implementation method to handle explicit next-available checks
  async getNextAvailableAvailability(doctorId: number) {
    const doctor = await this.doctorRepository.findOne({
      where: { id: doctorId },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const todayDate = new Date();
    const nextData = await this.getAdvancedNextAvailable(doctor, todayDate);

    return {
      doctorId: doctor.id,
      doctorName: doctor.name,
      nextAvailableAppointmentDay: nextData.nextAvailableAppointmentDay,
      nextAvailableSlot: nextData.nextAvailableSlot,
      tokenNumber: nextData.tokenNumber,
      reportingTime: nextData.reportingTime,
      allAvailableSlotsOnThatDay: nextData.allAvailableSlotsOnThatDay,
    };
  }

  // Dynamic booking logic checking individual date slots without global counters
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

    return {
      message: 'Appointment successfully booked!',
      appointment: savedAppointment,
    };
  }
}