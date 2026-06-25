# Next Available Day Appointment Booking

Tech Stack:
- NestJS
- TypeScript
- PostgreSQL
- TypeORM

Objective:
Enable patients to book appointments.
If today's slots are full, automatically suggest the next available appointment day.




{
  "name": "Dr. Amit",
  "specialization": "General",
  "availableDays": ["MONDAY","TUESDAY"],
  "weeklyOff": ["SUNDAY"],
  "startTime": "09:00",
  "endTime": "17:00",
  "slotDuration": 15,
  "isManualCapacity": true,
  "manualCapacity": 20
}