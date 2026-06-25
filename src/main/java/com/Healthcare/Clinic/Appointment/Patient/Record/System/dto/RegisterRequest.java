package com.Healthcare.Clinic.Appointment.Patient.Record.System.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {
    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 6, message = "Password must be at least 6 characters")
    private String password;

    @NotBlank(message = "Role is required")
    private String role; // ADMIN, DOCTOR, PATIENT

    // Patient specific fields
    private Integer age;
    private String gender;
    private String phone;

    // Doctor specific fields
    private String specialization;
    private Boolean availableStatus;
}
