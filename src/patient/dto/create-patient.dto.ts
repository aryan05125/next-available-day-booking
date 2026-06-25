import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';

export class CreatePatientDto {
  @IsPhoneNumber('IN')
  phoneNumber: string;

  @IsString()
  @IsNotEmpty()
  patientName: string;

  @IsOptional()
  @IsString()
  reasonForVisit?: string;

  @IsNumber()
  doctorId: number;
}