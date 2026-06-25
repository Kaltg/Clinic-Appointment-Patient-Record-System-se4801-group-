package com.Healthcare.Clinic.Appointment.Patient.Record.System.controller;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PrescriptionDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PrescriptionRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.service.PrescriptionService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionService prescriptionService;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<PrescriptionDTO> createPrescription(
            @Valid @RequestBody PrescriptionRequest request,
            Principal principal) {
        PrescriptionDTO prescription = prescriptionService.createPrescription(principal.getName(), request);
        return new ResponseEntity<>(prescription, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<PrescriptionDTO> getPrescriptionById(
            @PathVariable Long id,
            Principal principal) {
        PrescriptionDTO prescription = prescriptionService.getPrescriptionById(id, principal.getName());
        return ResponseEntity.ok(prescription);
    }
}
