package com.Healthcare.Clinic.Appointment.Patient.Record.System.controller;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.MedicalRecordDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.MedicalRecordRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UpdateMedicalRecordRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.service.MedicalRecordService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/medical-records")
public class MedicalRecordController {

    @Autowired
    private MedicalRecordService medicalRecordService;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<MedicalRecordDTO> createMedicalRecord(
            @Valid @RequestBody MedicalRecordRequest request,
            Principal principal) {
        MedicalRecordDTO record = medicalRecordService.createMedicalRecord(principal.getName(), request);
        return new ResponseEntity<>(record, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<MedicalRecordDTO> getMedicalRecordById(
            @PathVariable Long id,
            Principal principal) {
        MedicalRecordDTO record = medicalRecordService.getMedicalRecordById(id, principal.getName());
        return ResponseEntity.ok(record);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<MedicalRecordDTO> updateMedicalRecord(
            @PathVariable Long id,
            @Valid @RequestBody UpdateMedicalRecordRequest request,
            Principal principal) {
        MedicalRecordDTO record = medicalRecordService.updateMedicalRecord(id, request, principal.getName());
        return ResponseEntity.ok(record);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteMedicalRecord(@PathVariable Long id) {
        medicalRecordService.deleteMedicalRecord(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<org.springframework.data.domain.Page<MedicalRecordDTO>> getMedicalRecords(
            @RequestParam(required = false) Long patientId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id,desc") String[] sort,
            Principal principal) {

        String sortField = sort[0];
        org.springframework.data.domain.Sort.Direction sortDirection = sort.length > 1 && sort[1].equalsIgnoreCase("asc")
                ? org.springframework.data.domain.Sort.Direction.ASC
                : org.springframework.data.domain.Sort.Direction.DESC;

        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size, org.springframework.data.domain.Sort.by(sortDirection, sortField));
        org.springframework.data.domain.Page<MedicalRecordDTO> result = medicalRecordService.getMedicalRecords(principal.getName(), pageable, patientId);
        return ResponseEntity.ok(result);
    }
}
