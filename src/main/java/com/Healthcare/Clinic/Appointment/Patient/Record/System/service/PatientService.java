package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.PatientDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.ResourceNotFoundException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Patient;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Role;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.User;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PatientRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PatientService {

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private UserRepository userRepository;

    public Page<PatientDTO> getPatients(Pageable pageable) {
        return patientRepository.findAll(pageable).map(this::convertToDTO);
    }

    public PatientDTO getPatientById(Long id, String userEmail) {
        Patient patient = patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Validate authority: ADMIN, DOCTOR, or PATIENT (if requesting their own profile)
        if (user.getRole() == Role.PATIENT && !patient.getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not authorized to view this patient profile");
        }

        return convertToDTO(patient);
    }

    public List<PatientDTO> searchPatients(String name, String phone, Integer age) {
        List<Patient> patients = patientRepository.searchPatients(name, phone, age);
        return patients.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @Transactional
    public void deletePatient(Long id) {
        Patient patient = patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + id));

        // Deleting the user will cascade delete the patient
        userRepository.delete(patient.getUser());
    }

    public PatientDTO convertToDTO(Patient patient) {
        return PatientDTO.builder()
                .id(patient.getId())
                .name(patient.getUser().getName())
                .email(patient.getUser().getEmail())
                .age(patient.getAge())
                .gender(patient.getGender())
                .phone(patient.getPhone())
                .build();
    }
}
