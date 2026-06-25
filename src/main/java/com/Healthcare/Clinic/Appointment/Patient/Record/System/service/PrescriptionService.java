package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PrescriptionDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PrescriptionRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.BadRequestException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.ResourceNotFoundException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.*;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.MedicalRecordRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PrescriptionRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PrescriptionService {

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private MedicalRecordRepository medicalRecordRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public PrescriptionDTO createPrescription(String doctorEmail, PrescriptionRequest request) {
        User user = userRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + doctorEmail));

        Doctor doctor = user.getDoctor();
        if (doctor == null) {
            throw new BadRequestException("Only doctors can issue prescriptions");
        }

        MedicalRecord record = medicalRecordRepository.findById(request.getMedicalRecordId())
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found with ID: " + request.getMedicalRecordId()));

        // Verify that the doctor is the one who created the medical record (or allow any doctor)
        if (!record.getDoctor().getId().equals(doctor.getId())) {
            throw new AccessDeniedException("You are not authorized to issue prescriptions for this medical record");
        }

        Prescription prescription = Prescription.builder()
                .medicalRecord(record)
                .medication(request.getMedication())
                .dosage(request.getDosage())
                .instructions(request.getInstructions())
                .build();

        Prescription savedPrescription = prescriptionRepository.save(prescription);
        return convertToDTO(savedPrescription);
    }

    public PrescriptionDTO getPrescriptionById(Long id, String userEmail) {
        Prescription prescription = prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Validate authority
        MedicalRecord record = prescription.getMedicalRecord();
        if (user.getRole() == Role.PATIENT && !record.getPatient().getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not authorized to view this prescription");
        }

        return convertToDTO(prescription);
    }

    public PrescriptionDTO convertToDTO(Prescription prescription) {
        return PrescriptionDTO.builder()
                .id(prescription.getId())
                .medication(prescription.getMedication())
                .dosage(prescription.getDosage())
                .instructions(prescription.getInstructions())
                .medicalRecordId(prescription.getMedicalRecord().getId())
                .build();
    }
}
