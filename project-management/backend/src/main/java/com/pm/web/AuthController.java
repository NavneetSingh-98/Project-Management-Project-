package com.pm.web;

import com.pm.model.User;
import com.pm.service.AuthService;
import com.pm.service.ViewService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    record Register(@NotBlank @Size(max = 80) String name, @NotBlank @Email String email,
                    @NotBlank @Size(min = 8, max = 72) String password) {}

    record Login(@NotBlank String email, @NotBlank String password) {}

    record Forgot(@NotBlank @Email String email) {}

    record Reset(@NotBlank String token, @NotBlank @Size(min = 8, max = 72) String password) {}

    @PostMapping("/register")
    public Map<String, Object> register(@Valid @RequestBody Register body) {
        return auth.register(body.name(), body.email(), body.password());
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody Login body) {
        return auth.login(body.email(), body.password());
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@AuthenticationPrincipal User me) {
        auth.logout(me);
        return Map.of("message", "Logged out");
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal User me) {
        return ViewService.user(me);
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgot(@Valid @RequestBody Forgot body) {
        auth.forgotPassword(body.email());
        // same answer either way, so nobody can find out which emails are registered
        return Map.of("message", "If that email is registered, a reset link has been sent");
    }

    @PostMapping("/reset-password")
    public Map<String, String> reset(@Valid @RequestBody Reset body) {
        auth.resetPassword(body.token(), body.password());
        return Map.of("message", "Password changed. Please sign in.");
    }
}
