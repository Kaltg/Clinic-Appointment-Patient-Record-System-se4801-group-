package com.Healthcare.Clinic.Appointment.Patient.Record.System.controller;

import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.LoginRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.RegisterRequest;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.TokenResponse;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.dto.UserDTO;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.security.TokenBlacklistService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.Healthcare.Clinic.Appointment.Patient.Record.System.service.AuthService;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private TokenBlacklistService tokenBlacklistService;

    @PostMapping("/register")
    public ResponseEntity<UserDTO> register(@Valid @RequestBody RegisterRequest request) {
        UserDTO user = authService.register(request);
        return new ResponseEntity<>(user, HttpStatus.CREATED);
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        TokenResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(@RequestHeader("Authorization") String authHeader) {
        tokenBlacklistService.blacklistToken(authHeader);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Logged out successfully");
        return ResponseEntity.ok(response);
    }
}
