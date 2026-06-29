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

  // 🚀 ઇન્ટરનલ હેલ્પર ફંક્શન જે એડવાન્સ ૩૦ દિવસનું લોજિક રન કરે છે
  private async getAdvancedNextAvailable(doctor: Doctor, startDate: Date) {
    let nextDate = new Date(startDate);
    
    // ✅ ૧. આજની જ તારીખથી ચેકિંગ શરૂ કરવા માટે i = 0 થી શરૂ કર્યું (Loop through upcoming 30 days sequentially)
    for (let i = 0; i < 30; i++) {
      if (i > 0) {
        nextDate.setDate(nextDate.getDate() + 1);
      }
      
      const dayName = nextDate.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
      
      // ✅ ૨. Skip doctor's weekly off / non-working days
      if (doctor.availableDays.includes(dayName) && !doctor.weeklyOff.includes(dayName)) {
        const dateString = nextDate.toISOString().split('T')[0];

        // ✅ 🔑 ૩. Count booked appointments for each day sequentially
        const bookedAppointments = await this.appointmentRepository.find({
          where: {
            doctor: { id: doctor.id },
            appointmentDate: Raw((alias) => `TO_CHAR(${alias}, 'YYYY-MM-DD') = :date`, { date: dateString }),
          },
          select: ['appointmentTime'],
        });

        const bookedSlotsCount = bookedAppointments.length;

        // ✅ ૪. Check if at least one slot is available (Count check)
        if (bookedSlotsCount < doctor.totalSlots) {
          
          // ડોક્ટરના આખા દિવસના બધા પોસિબલ સ્લોટ્સ જનરેટ કરો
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

          // ઓલરેડી બુક થઈ ગયેલા ટાઈમ સ્લોટ્સનું લિસ્ટ બનાવો
          const bookedTimes = bookedAppointments.map(app => app.appointmentTime.substring(0, 5));

          // ✅ ૫. જે સ્લોટ બુક નથી થયા (Available slots) તેને ફિલ્ટર કરો
          const availableSlots = allSlots.filter(slot => !bookedTimes.includes(slot));

          // જો કોઈ વેલિડ સ્લોટ મળી જાય તો જ રિટર્ન કરો
          if (availableSlots.length > 0) {
            return {
              // ✅ ૬. Return first available date
              nextAvailableDate: dateString,
              // ✅ ૭. Return available slot(s) - પહેલો ઉપલબ્ધ સ્લોટ અને બાકીના ખાલી સ્લોટ્સ
              nextAvailableSlot: availableSlots[0],
              allAvailableSlotsOnThatDay: availableSlots,
            };
          }
        }
      }
    }
    
    return {
      nextAvailableDate: 'No upcoming working days with free slots scheduled in next 30 days',
      nextAvailableSlot: 'N/A',
      allAvailableSlotsOnThatDay: [],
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

    // ❌ જો ડોક્ટર આજે અવેલેબલ ન હોય તો આજથી જ આગામી દિવસો શોધશે
    if (!isWorkingToday) {
      const nextData = await this.getAdvancedNextAvailable(doctor, todayDate);
      return {
        available: false,
        message: 'Doctor is not available today',
        ...nextData,
      };
    }

    // ❌ જો આજના સ્લોટ્સ ફૂલ થઈ ગયા હોય તો આજથી જ આગળ સર્ચ કરશે
    if (doctor.availableSlots <= 0) {
      const nextData = await this.getAdvancedNextAvailable(doctor, todayDate);
      return {
        available: false,
        message: 'No slots available today',
        ...nextData,
      };
    }

    // ✅ જો આજે સ્લોટ્સ અવેલેબલ હોય તો આજના સ્લોટ્સ જનરેટ કરીને આપશે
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

  // ✅ નવો એન્ડપોઇન્ટ હેન્ડલ કરવા માટેની પબ્લિક મેથડ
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
      ...nextData,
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