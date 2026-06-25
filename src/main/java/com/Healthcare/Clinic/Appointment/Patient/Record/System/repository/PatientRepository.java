package com.Healthcare.Clinic.Appointment.Patient.Record.System.repository;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    
    @Query("SELECT p FROM Patient p JOIN p.user u WHERE " +
           "(:name IS NULL OR LOWER(u.name) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
           "(:phone IS NULL OR p.phone LIKE CONCAT('%', :phone, '%')) AND " +
           "(:age IS NULL OR p.age = :age)")
    List<Patient> searchPatients(
            @Param("name") String name, 
            @Param("phone") String phone, 
            @Param("age") Integer age);
}
