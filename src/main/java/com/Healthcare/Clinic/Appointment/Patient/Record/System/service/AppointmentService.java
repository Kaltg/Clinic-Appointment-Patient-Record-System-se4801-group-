package com.Healthcare.Clinic.Appointment.Patient.Record.System.service;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.AppointmentDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.AppointmentRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UpdateAppointmentRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.BadRequestException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.exception.ResourceNotFoundException;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.*;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.AppointmentRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.DoctorRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.PatientRepository;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public AppointmentDTO bookAppointment(String patientEmail, AppointmentRequest request) {
        User user = userRepository.findByEmail(patientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + patientEmail));

        Patient patient = user.getPatient();
        if (patient == null) {
            throw new BadRequestException("Only patients can book appointments");
        }

        Doctor doctor = doctorRepository.findById(request.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with ID: " + request.getDoctorId()));

        if (!doctor.getAvailableStatus()) {
            throw new BadRequestException("Doctor is not available for appointments");
        }

        // Prevent double booking for Doctor
        boolean doctorBooked = appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndNotCancelled(
                doctor.getId(), request.getAppointmentDate(), request.getAppointmentTime()
        );
        if (doctorBooked) {
            throw new BadRequestException("Doctor is already booked at this date and time");
        }

        // Prevent double booking for Patient
        boolean patientBooked = appointmentRepository.existsByPatientIdAndAppointmentDateAndAppointmentTimeAndNotCancelled(
                patient.getId(), request.getAppointmentDate(), request.getAppointmentTime()
        );
        if (patientBooked) {
            throw new BadRequestException("You already have an appointment booked at this date and time");
        }

        Appointment appointment = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentDate(request.getAppointmentDate())
                .appointmentTime(request.getAppointmentTime())
                .status(AppointmentStatus.PENDING)
                .build();

        Appointment savedAppointment = appointmentRepository.save(appointment);
        return convertToDTO(savedAppointment);
    }

    public Page<AppointmentDTO> getAppointments(String userEmail, Pageable pageable, String status) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        AppointmentStatus statusEnum = null;
        if (status != null && !status.trim().isEmpty()) {
            try {
                statusEnum = AppointmentStatus.valueOf(status.toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid status filter. Status must be PENDING, APPROVED, or CANCELLED");
            }
        }

        if (user.getRole() == Role.ADMIN) {
            if (statusEnum != null) {
                return appointmentRepository.findByStatus(statusEnum, pageable).map(this::convertToDTO);
            }
            return appointmentRepository.findAll(pageable).map(this::convertToDTO);
        } else if (user.getRole() == Role.DOCTOR) {
            if (statusEnum != null) {
                return appointmentRepository.findByDoctorIdAndStatus(user.getId(), statusEnum, pageable).map(this::convertToDTO);
            }
            return appointmentRepository.findByDoctorId(user.getId(), pageable).map(this::convertToDTO);
        } else {
            if (statusEnum != null) {
                return appointmentRepository.findByPatientIdAndStatus(user.getId(), statusEnum, pageable).map(this::convertToDTO);
            }
            return appointmentRepository.findByPatientId(user.getId(), pageable).map(this::convertToDTO);
        }
    }

    public AppointmentDTO getAppointmentById(Long id, String userEmail) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Validate authority: ADMIN, DOCTOR of this appointment, or PATIENT of this appointment
        if (user.getRole() != Role.ADMIN 
                && !appointment.getDoctor().getId().equals(user.getId()) 
                && !appointment.getPatient().getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not authorized to view this appointment");
        }

        return convertToDTO(appointment);
    }

    @Transactional
    public AppointmentDTO updateAppointmentStatus(Long id, UpdateAppointmentRequest request, String userEmail) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        AppointmentStatus newStatus;
        try {
            newStatus = AppointmentStatus.valueOf(request.getStatus().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status: " + request.getStatus());
        }

        // Validate authority
        if (user.getRole() == Role.PATIENT) {
            // Patient can only CANCEL their own appointment
            if (!appointment.getPatient().getId().equals(user.getId())) {
                throw new AccessDeniedException("You are not authorized to modify this appointment");
            }
            if (newStatus != AppointmentStatus.CANCELLED) {
                throw new BadRequestException("Patients are only allowed to cancel their own appointments");
            }
        } else if (user.getRole() == Role.DOCTOR) {
            // Doctor can only modify their own appointments
            if (!appointment.getDoctor().getId().equals(user.getId())) {
                throw new AccessDeniedException("You are not authorized to modify this appointment");
            }
        }

        appointment.setStatus(newStatus);
        Appointment updatedAppointment = appointmentRepository.save(appointment);
        return convertToDTO(updatedAppointment);
    }

    @Transactional
    public void deleteAppointment(Long id) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with ID: " + id));
        appointmentRepository.delete(appointment);
    }

    public AppointmentDTO convertToDTO(Appointment appointment) {
        return AppointmentDTO.builder()
                .id(appointment.getId())
                .appointmentDate(appointment.getAppointmentDate())
                .appointmentTime(appointment.getAppointmentTime())
                .status(appointment.getStatus().name())
                .patientId(appointment.getPatient().getId())
                .patientName(appointment.getPatient().getUser().getName())
                .doctorId(appointment.getDoctor().getId())
                .doctorName(appointment.getDoctor().getUser().getName())
                .build();
    }
}
