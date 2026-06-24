import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Doctor } from './entities/doctor.entity';
import { CreateDoctorDto } from './dto/create-doctor.dto';

@Injectable()
export class DoctorService {
  constructor(
    @InjectRepository(Doctor)
    private doctorRepository: Repository<Doctor>,
  ) {}

  create(createDoctorDto: CreateDoctorDto) {
    let totalSlots = 0;

    if (
      createDoctorDto.isManualCapacity &&
      createDoctorDto.manualCapacity
    ) {
      totalSlots = createDoctorDto.manualCapacity;
    } else {
      const start = new Date(`2000-01-01T${createDoctorDto.startTime}:00`);
      const end = new Date(`2000-01-01T${createDoctorDto.endTime}:00`);

      const totalMinutes =
        (end.getTime() - start.getTime()) / (1000 * 60);

      totalSlots = Math.floor(
        totalMinutes / createDoctorDto.slotDuration,
      );
    }

    const doctor = this.doctorRepository.create({
      ...createDoctorDto,
      totalSlots,
      bookedSlots: 0,
      availableSlots: totalSlots,
    });

    return this.doctorRepository.save(doctor);
  }

  findAll() {
    return this.doctorRepository.find();
  }
}