package com.Healthcare.Clinic.Appointment.Patient.Record.System.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateAppointmentRequest {
    @NotBlank(message = "Status is required")
    private String status;
}
