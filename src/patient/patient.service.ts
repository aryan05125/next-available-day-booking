import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Patient } from './entities/patient.entity';
import { Doctor } from '../doctor/entities/doctor.entity';

import { CreatePatientDto } from './dto/create-patient.dto';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(Patient)
    private patientRepository: Repository<Patient>,

    @InjectRepository(Doctor)
    private doctorRepository: Repository<Doctor>,
  ) {}

  async create(createPatientDto: CreatePatientDto) {
    const doctor = await this.doctorRepository.findOne({
      where: {
        id: createPatientDto.doctorId,
      },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const existingPatient =
      await this.patientRepository.findOne({
        where: {
          phoneNumber: createPatientDto.phoneNumber,
        },
      });

    if (existingPatient) {
      throw new ConflictException(
        'Patient with this phone number already exists',
      );
    }

    const patient =
      this.patientRepository.create(createPatientDto);

    return this.patientRepository.save(patient);
  }

  async findAll() {
    return this.patientRepository.find({
      relations: {
        doctor: true,
      },
    });
  }
}