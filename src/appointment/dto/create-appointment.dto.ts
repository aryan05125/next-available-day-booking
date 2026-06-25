import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateAppointmentDto {
   @IsNumber()
  @Min(1)
  @IsNotEmpty({ message: 'Doctor ID is required' })
  doctorId: number;

   @IsNumber()
  @Min(1)
  @IsNotEmpty({ message: 'Patient ID is required' })
  patientId: number;

   @IsDateString({}, { message: 'Appointment date must be a valid ISO date string (YYYY-MM-DD)' })
  @IsNotEmpty({ message: 'Appointment date is required' })
  appointmentDate: string;

   @IsString()
  @IsNotEmpty({ message: 'Appointment time is required' })
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'Appointment time must be in HH:mm format (e.g., 14:30)',
  })
  appointmentTime: string;

   @IsOptional()
  @IsString()
  slotTime?: string;

   @IsString()
  @IsNotEmpty({ message: 'Reason for visit is required' })
  reasonForVisit: string;

   @IsOptional()
  @IsString()
  status?: string;
}