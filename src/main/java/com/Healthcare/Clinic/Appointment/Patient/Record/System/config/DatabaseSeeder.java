package com.Healthcare.Clinic.Appointment.Patient.Record.System.config;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.*;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.DoctorRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PatientRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        // Seed default Admin if not exists
        if (!userRepository.existsByEmail("admin@clinic.com")) {
            User admin = User.builder()
                    .name("System Admin")
                    .email("admin@clinic.com")
                    .password(passwordEncoder.encode("admin123"))
                    .role(Role.ADMIN)
                    .build();
            userRepository.save(admin);
        }

        // Seed default Doctor if not exists
        if (!userRepository.existsByEmail("doctor@clinic.com")) {
            User doctorUser = User.builder()
                    .name("Dr. Jane Smith")
                    .email("doctor@clinic.com")
                    .password(passwordEncoder.encode("doctor123"))
                    .role(Role.DOCTOR)
                    .build();
            User savedUser = userRepository.save(doctorUser);

            Doctor doctor = Doctor.builder()
                    .user(savedUser)
                    .specialization("Cardiology")
                    .availableStatus(true)
                    .build();
            doctorRepository.save(doctor);
        }

        // Seed default Patient if not exists
        if (!userRepository.existsByEmail("patient@clinic.com")) {
            User patientUser = User.builder()
                    .name("John Doe")
                    .email("patient@clinic.com")
                    .password(passwordEncoder.encode("patient123"))
                    .role(Role.PATIENT)
                    .build();
            User savedUser = userRepository.save(patientUser);

            Patient patient = Patient.builder()
                    .user(savedUser)
                    .age(35)
                    .gender("Male")
                    .phone("123-456-7890")
                    .build();
            patientRepository.save(patient);
        }
    }
}
