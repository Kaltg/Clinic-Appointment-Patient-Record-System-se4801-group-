package com.Healthcare.Clinic.Appointment.Patient.Record.System.repository;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Appointment;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.AppointmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    
    Page<Appointment> findByPatientId(Long patientId, Pageable pageable);
    
    Page<Appointment> findByDoctorId(Long doctorId, Pageable pageable);
    
    Page<Appointment> findByStatus(AppointmentStatus status, Pageable pageable);
    
    Page<Appointment> findByPatientIdAndStatus(Long patientId, AppointmentStatus status, Pageable pageable);
    
    Page<Appointment> findByDoctorIdAndStatus(Long doctorId, AppointmentStatus status, Pageable pageable);

    @Query("SELECT COUNT(a) > 0 FROM Appointment a WHERE a.doctor.id = :doctorId " +
           "AND a.appointmentDate = :date AND a.appointmentTime = :time " +
           "AND a.status != 'CANCELLED'")
    boolean existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndNotCancelled(
            @Param("doctorId") Long doctorId,
            @Param("date") LocalDate date,
            @Param("time") LocalTime time);

    @Query("SELECT COUNT(a) > 0 FROM Appointment a WHERE a.patient.id = :patientId " +
           "AND a.appointmentDate = :date AND a.appointmentTime = :time " +
           "AND a.status != 'CANCELLED'")
    boolean existsByPatientIdAndAppointmentDateAndAppointmentTimeAndNotCancelled(
            @Param("patientId") Long patientId,
            @Param("date") LocalDate date,
            @Param("time") LocalTime time);
}
