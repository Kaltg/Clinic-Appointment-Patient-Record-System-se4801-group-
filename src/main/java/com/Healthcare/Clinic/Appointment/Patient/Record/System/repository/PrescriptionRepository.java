package com.Healthcare.Clinic.Appointment.Patient.Record.System.repository;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByMedicalRecordId(Long medicalRecordId);
}
