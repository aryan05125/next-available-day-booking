export class CreateDoctorDto {
  name: string;

  specialization?: string;

  availableDays: string[];

  weeklyOff: string[];

  startTime: string;

  endTime: string;

  slotDuration: number;

 
  isManualCapacity?: boolean;

  manualCapacity?: number;
}