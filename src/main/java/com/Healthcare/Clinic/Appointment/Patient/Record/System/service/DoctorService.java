package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.DoctorDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.DoctorRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UpdateDoctorRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.BadRequestException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.ResourceNotFoundException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Doctor;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Role;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.User;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.DoctorRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DoctorService {

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Page<DoctorDTO> getDoctors(String specialization, Pageable pageable) {
        Page<Doctor> doctors;
        if (specialization != null && !specialization.trim().isEmpty()) {
            doctors = doctorRepository.findBySpecializationContainingIgnoreCase(specialization, pageable);
        } else {
            doctors = doctorRepository.findAll(pageable);
        }
        return doctors.map(this::convertToDTO);
    }

    public DoctorDTO getDoctorById(Long id) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with ID: " + id));
        return convertToDTO(doctor);
    }

    @Transactional
    public DoctorDTO createDoctor(DoctorRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email is already in use");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.DOCTOR)
                .build();

        User savedUser = userRepository.save(user);

        Doctor doctor = Doctor.builder()
                .user(savedUser)
                .specialization(request.getSpecialization())
                .availableStatus(request.getAvailableStatus())
                .build();

        Doctor savedDoctor = doctorRepository.save(doctor);
        return convertToDTO(savedDoctor);
    }

    @Transactional
    public DoctorDTO updateDoctor(Long id, UpdateDoctorRequest request) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with ID: " + id));

        User user = doctor.getUser();
        user.setName(request.getName());
        userRepository.save(user);

        doctor.setSpecialization(request.getSpecialization());
        doctor.setAvailableStatus(request.getAvailableStatus());
        Doctor updatedDoctor = doctorRepository.save(doctor);

        return convertToDTO(updatedDoctor);
    }

    @Transactional
    public void deleteDoctor(Long id) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with ID: " + id));
        
        // Deleting the user will cascade delete the doctor
        userRepository.delete(doctor.getUser());
    }

    public DoctorDTO convertToDTO(Doctor doctor) {
        return DoctorDTO.builder()
                .id(doctor.getId())
                .name(doctor.getUser().getName())
                .email(doctor.getUser().getEmail())
                .specialization(doctor.getSpecialization())
                .availableStatus(doctor.getAvailableStatus())
                .build();
    }
}
