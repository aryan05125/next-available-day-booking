export class CreateDoctorDto {
    name: string;
    specialization?: string;
    availableDays: string[];
    weeklyOff: string[];
  }