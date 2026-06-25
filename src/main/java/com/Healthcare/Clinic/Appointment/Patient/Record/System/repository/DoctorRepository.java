package com.Healthcare.Clinic.Appointment.Patient.Record.System.repository;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Doctor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Page<Doctor> findBySpecializationContainingIgnoreCase(String specialization, Pageable pageable);
    List<Doctor> findBySpecializationContainingIgnoreCase(String specialization);
}
