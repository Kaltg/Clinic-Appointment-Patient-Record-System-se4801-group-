package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.MedicalRecordDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.MedicalRecordRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PrescriptionDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UpdateMedicalRecordRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.BadRequestException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.ResourceNotFoundException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.*;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.DoctorRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.MedicalRecordRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PatientRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
public class MedicalRecordService {

    @Autowired
    private MedicalRecordRepository medicalRecordRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public MedicalRecordDTO createMedicalRecord(String doctorEmail, MedicalRecordRequest request) {
        User user = userRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + doctorEmail));

        Doctor doctor = user.getDoctor();
        if (doctor == null) {
            throw new BadRequestException("Only doctors can create medical records");
        }

        Patient patient = patientRepository.findById(request.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + request.getPatientId()));

        MedicalRecord medicalRecord = MedicalRecord.builder()
                .patient(patient)
                .doctor(doctor)
                .diagnosis(request.getDiagnosis())
                .treatment(request.getTreatment())
                .build();

        MedicalRecord savedRecord = medicalRecordRepository.save(medicalRecord);
        return convertToDTO(savedRecord);
    }

    public MedicalRecordDTO getMedicalRecordById(Long id, String userEmail) {
        MedicalRecord record = medicalRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found with ID: " + id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Validate authority: ADMIN, DOCTOR, or PATIENT (if it's their own record)
        if (user.getRole() == Role.PATIENT && !record.getPatient().getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not authorized to view this medical record");
        }

        return convertToDTO(record);
    }

    @Transactional
    public MedicalRecordDTO updateMedicalRecord(Long id, UpdateMedicalRecordRequest request, String doctorEmail) {
        MedicalRecord record = medicalRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found with ID: " + id));

        User user = userRepository.findByEmail(doctorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + doctorEmail));

        // Only the assigning doctor or Admin can update the record
        if (user.getRole() == Role.DOCTOR && !record.getDoctor().getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not authorized to update this medical record");
        }

        record.setDiagnosis(request.getDiagnosis());
        record.setTreatment(request.getTreatment());
        MedicalRecord updatedRecord = medicalRecordRepository.save(record);

        return convertToDTO(updatedRecord);
    }

    @Transactional
    public void deleteMedicalRecord(Long id) {
        MedicalRecord record = medicalRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found with ID: " + id));
        medicalRecordRepository.delete(record);
    }

    public org.springframework.data.domain.Page<MedicalRecordDTO> getMedicalRecords(String userEmail, org.springframework.data.domain.Pageable pageable, Long patientId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        if (user.getRole() == Role.PATIENT) {
            return medicalRecordRepository.findByPatientId(user.getId(), pageable).map(this::convertToDTO);
        } else if (user.getRole() == Role.DOCTOR) {
            if (patientId != null) {
                return medicalRecordRepository.findByPatientId(patientId, pageable).map(this::convertToDTO);
            }
            return medicalRecordRepository.findByDoctorId(user.getId(), pageable).map(this::convertToDTO);
        } else {
            if (patientId != null) {
                return medicalRecordRepository.findByPatientId(patientId, pageable).map(this::convertToDTO);
            }
            return medicalRecordRepository.findAll(pageable).map(this::convertToDTO);
        }
    }

    public MedicalRecordDTO convertToDTO(MedicalRecord record) {
        return MedicalRecordDTO.builder()
                .id(record.getId())
                .diagnosis(record.getDiagnosis())
                .treatment(record.getTreatment())
                .patientId(record.getPatient().getId())
                .patientName(record.getPatient().getUser().getName())
                .doctorId(record.getDoctor().getId())
                .doctorName(record.getDoctor().getUser().getName())
                .createdAt(record.getCreatedAt())
                .prescriptions(record.getPrescriptions().stream().map(p -> PrescriptionDTO.builder()
                        .id(p.getId())
                        .medication(p.getMedication())
                        .dosage(p.getDosage())
                        .instructions(p.getInstructions())
                        .medicalRecordId(record.getId())
                        .build()).collect(Collectors.toList()))
                .build();
    }
}
