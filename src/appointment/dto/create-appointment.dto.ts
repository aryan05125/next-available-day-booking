import {
    IsDateString,
    IsNotEmpty,
    IsNumber,
    IsString,
    Matches,
    Min,
  } from 'class-validator';
  
  export class CreateAppointmentDto {
    @IsNumber()
    @Min(1)
    doctorId: number;
  
    @IsNumber()
    @Min(1)
    patientId: number;
  
    @IsDateString()
    appointmentDate: string;
  
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
      message: 'Appointment time must be in HH:mm format',
    })
    appointmentTime: string;
  
    @IsString()
    @IsNotEmpty()
    reasonForVisit: string;
  }