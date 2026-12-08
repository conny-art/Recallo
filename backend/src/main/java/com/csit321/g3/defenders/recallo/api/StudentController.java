package com.csit321.g3.defenders.recallo.api;
 
import lombok.Getter;
import lombok.Setter;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.csit321.g3.defenders.recallo.model.Student;
import com.csit321.g3.defenders.recallo.repository.StudentRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.net.URI;
import java.util.List;
 
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;
 
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/students")
public class StudentController {
 
    private final StudentRepository repository;
    private final BCryptPasswordEncoder passwordEncoder;
 
    public StudentController(StudentRepository repository, BCryptPasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }
 
    @GetMapping
    public List<Student> findAll() {
        return repository.findAll();
    }
 
    @GetMapping("/{id}")
    public Student findById(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Student not found"));
    }
 
    // Register
    @PostMapping
    public ResponseEntity<Student> create(@Valid @RequestBody Student student) {
        if (student.getPassword() == null || student.getPassword().trim().isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Password is required");
        }
        String email = student.getEmail().trim().toLowerCase();
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(CONFLICT, "An account with this email already exists");
        }
        student.setEmail(email);
        student.setPasswordHash(passwordEncoder.encode(student.getPassword()));
        student.setPassword(null);
        Student saved = repository.save(student);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();
        return ResponseEntity.created(location).body(saved);
    }
 
    // Login: returns the student if the email and password match
    @PostMapping("/login")
    public Student login(@RequestBody LoginRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim();
        String password = request.getPassword() == null ? "" : request.getPassword();
        return repository.findByEmailIgnoreCase(email)
                .filter(s -> passwordEncoder.matches(password, s.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED, "Incorrect email or password"));
    }
 
    // Update account: name and email, plus the password when newPassword is given
    // (changing the password requires the correct current password).
    @PutMapping("/{id}")
    public Student update(@PathVariable Long id, @Valid @RequestBody UpdateRequest request) {
        Student existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Student not found"));

        String email = request.getEmail().trim().toLowerCase();
        if (!email.equalsIgnoreCase(existing.getEmail()) && repository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(CONFLICT, "An account with this email already exists");
        }

        String newPassword = request.getNewPassword();
        if (newPassword != null && !newPassword.isEmpty()) {
            String currentPassword = request.getCurrentPassword() == null ? "" : request.getCurrentPassword();
            if (!passwordEncoder.matches(currentPassword, existing.getPasswordHash())) {
                throw new ResponseStatusException(BAD_REQUEST, "Your current password is incorrect");
            }
            if (newPassword.length() < 8) {
                throw new ResponseStatusException(BAD_REQUEST, "Use a new password with at least 8 characters");
            }
            existing.setPasswordHash(passwordEncoder.encode(newPassword));
        }

        existing.setName(request.getName().trim());
        existing.setEmail(email);
        return repository.save(existing);
    }
 
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(NOT_FOUND, "Student not found");
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
 
    @Getter
    @Setter
    public static class LoginRequest {
        private String email;
        private String password;
    }

    @Getter
    @Setter
    public static class UpdateRequest {
        @NotBlank(message = "Enter your full name")
        private String name;

        @NotBlank(message = "Enter your email address")
        @Email(message = "Enter a valid email address")
        private String email;

        private String currentPassword;
        private String newPassword;
    }
}
