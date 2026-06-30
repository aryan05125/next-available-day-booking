import {
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { AppointmentService } from './appointment.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

@Controller('appointment')
export class AppointmentController {
  constructor(
    private readonly appointmentService: AppointmentService,
  ) {}

  @Get('doctor/:doctorId/availability')
  getDoctorAvailability(
    @Param('doctorId') doctorId: string,
  ) {
    return this.appointmentService.getDoctorAvailability(
      Number(doctorId),
    );
  }

  // ✅ આ એન્ડપોઇન્ટ હવે સર્વિસના નવા લોજિક મુજબ જો સ્લોટ્સ ફૂલ હશે તો ટોકન નંબર અને રિપોર્ટિંગ ટાઈમ સાથેનો નવો રિસ્પોન્સ આપશે
  @Get('doctor/:doctorId/today-availability')
  getTodayAvailability(
    @Param('doctorId') doctorId: string,
  ) {
    return this.appointmentService.getTodayAvailability(
      Number(doctorId),
    );
  }

  @Get('doctor/:doctorId/next-available')
  getNextAvailable(
    @Param('doctorId') doctorId: string,
  ) {
    return this.appointmentService.getNextAvailableAvailability(
      Number(doctorId),
    );
  }

  @Post('confirm')
  confirmBooking(
    @Body() createAppointmentDto: CreateAppointmentDto,
  ) {
    const { doctorId, patientId, appointmentTime, slotTime, appointmentDate } = createAppointmentDto;
    
    const finalSlotTime = slotTime || appointmentTime;

    return this.appointmentService.bookAppointment(
      Number(doctorId),
      Number(patientId),
      finalSlotTime, 
      new Date(appointmentDate),
    );
  }
}