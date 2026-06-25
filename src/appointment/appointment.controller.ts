import { Controller, Get, Param } from '@nestjs/common';
import { AppointmentService } from './appointment.service';

@Controller('appointment')
export class AppointmentController {
  constructor(
    private readonly appointmentService: AppointmentService,
  ) {}

  @Get('doctor/:doctorId/availability')
  getDoctorAvailability(
    @Param('doctorId') doctorId: number,
  ) {
    return this.appointmentService.getDoctorAvailability(
      Number(doctorId),
    );
  }
}