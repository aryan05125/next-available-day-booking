export class CreatePatientDto {
    phoneNumber: string;
  
    patientName: string;
  
    reasonForVisit?: string;
  
    doctorId: number;
  }