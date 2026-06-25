import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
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

  async create(createDoctorDto: CreateDoctorDto) {
    let totalSlots = 0;

    const start = new Date(
      `2000-01-01T${createDoctorDto.startTime}:00`,
    );

    const end = new Date(
      `2000-01-01T${createDoctorDto.endTime}:00`,
    );

    if (end <= start) {
      throw new BadRequestException(
        'End time must be greater than start time',
      );
    }

    if (createDoctorDto.slotDuration <= 0) {
      throw new BadRequestException(
        'Slot duration must be greater than zero',
      );
    }

    if (createDoctorDto.isManualCapacity) {
      if (
        !createDoctorDto.manualCapacity ||
        createDoctorDto.manualCapacity <= 0
      ) {
        throw new BadRequestException(
          'Manual capacity must be greater than zero',
        );
      }

      totalSlots = createDoctorDto.manualCapacity;
    } else {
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

    return await this.doctorRepository.save(doctor);
  }

  async findAll() {
    return await this.doctorRepository.find();
  }
}