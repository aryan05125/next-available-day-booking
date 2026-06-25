import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateDoctorDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  specialization?: string;

  @IsArray()
  availableDays: string[];

  @IsArray()
  weeklyOff: string[];

  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  startTime: string;

  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  endTime: string;

  @IsNumber()
  @IsIn([10, 15, 30], {
    message: 'Slot duration must be 10, 15, or 30 minutes',
  })
  slotDuration: number;

  @IsOptional()
  @IsBoolean()
  isManualCapacity?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  manualCapacity?: number;
}