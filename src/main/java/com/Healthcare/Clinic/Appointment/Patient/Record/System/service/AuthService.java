package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.LoginRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.RegisterRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.TokenResponse;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UserDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.BadRequestException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Doctor;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Patient;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Role;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.User;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.DoctorRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PatientRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.security.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    @Transactional
    public UserDTO register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email is already in use");
        }

        Role role;
        try {
            role = Role.valueOf(request.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role. Role must be ADMIN, DOCTOR, or PATIENT");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .build();

        User savedUser = userRepository.save(user);

        if (role == Role.PATIENT) {
            if (request.getAge() == null || request.getGender() == null) {
                throw new BadRequestException("Age and Gender are required for Patient registration");
            }
            Patient patient = Patient.builder()
                    .user(savedUser)
                    .age(request.getAge())
                    .gender(request.getGender())
                    .phone(request.getPhone())
                    .build();
            patientRepository.save(patient);
        } else if (role == Role.DOCTOR) {
            if (request.getSpecialization() == null) {
                throw new BadRequestException("Specialization is required for Doctor registration");
            }
            Doctor doctor = Doctor.builder()
                    .user(savedUser)
                    .specialization(request.getSpecialization())
                    .availableStatus(request.getAvailableStatus() != null ? request.getAvailableStatus() : true)
                    .build();
            doctorRepository.save(doctor);
        }

        return UserDTO.builder()
                .id(savedUser.getId())
                .name(savedUser.getName())
                .email(savedUser.getEmail())
                .role(savedUser.getRole().name())
                .build();
    }

    public TokenResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadRequestException("Invalid email or password"));

        String token = jwtUtils.generateToken(user.getEmail(), user.getRole().name());

        return TokenResponse.builder()
                .token(token)
                .email(user.getEmail())
                .role(user.getRole().name())
                .name(user.getName())
                .id(user.getId())
                .build();
    }
}
