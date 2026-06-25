  import { Module } from '@nestjs/common';
  import { TypeOrmModule } from '@nestjs/typeorm';

  import { Appointment } from './entities/appointment.entity';
  import { AppointmentController } from './appointment.controller';
  import { AppointmentService } from './appointment.service';

  import { Doctor } from '../doctor/entities/doctor.entity';
  import { Patient } from '../patient/entities/patient.entity';

  @Module({
    imports: [
      TypeOrmModule.forFeature([
        Appointment,
        Doctor,
        Patient,
      ]),
    ],
    controllers: [AppointmentController],
    providers: [AppointmentService],
    exports: [AppointmentService],
  })
  export class AppointmentModule {}