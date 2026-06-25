package com.Healthcare.Clinic.Appointment.Patient.Record.System.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DoctorDTO {
    private Long id;
    private String name;
    private String email;
    private String specialization;
    private Boolean availableStatus;
}
