package com.Healthcare.Clinic.Appointment.Patient.Record.System.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionDTO {
    private Long id;
    private String medication;
    private String dosage;
    private String instructions;
    private Long medicalRecordId;
}
