package com.Healthcare.Clinic.Appointment.Patient.Record.System.controller;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.AppointmentDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.AppointmentRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UpdateAppointmentRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<AppointmentDTO> bookAppointment(
            @Valid @RequestBody AppointmentRequest request,
            Principal principal) {
        AppointmentDTO appointment = appointmentService.bookAppointment(principal.getName(), request);
        return new ResponseEntity<>(appointment, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<Page<AppointmentDTO>> getAppointments(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id,desc") String[] sort,
            Principal principal) {

        String sortField = sort[0];
        Sort.Direction sortDirection = sort.length > 1 && sort[1].equalsIgnoreCase("asc")
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;

        Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortField));
        Page<AppointmentDTO> result = appointmentService.getAppointments(principal.getName(), pageable, status);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<AppointmentDTO> getAppointmentById(
            @PathVariable Long id,
            Principal principal) {
        AppointmentDTO appointment = appointmentService.getAppointmentById(id, principal.getName());
        return ResponseEntity.ok(appointment);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR', 'PATIENT')")
    public ResponseEntity<AppointmentDTO> updateAppointmentStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAppointmentRequest request,
            Principal principal) {
        AppointmentDTO appointment = appointmentService.updateAppointmentStatus(id, request, principal.getName());
        return ResponseEntity.ok(appointment);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        appointmentService.deleteAppointment(id);
        return ResponseEntity.noContent().build();
    }
}
