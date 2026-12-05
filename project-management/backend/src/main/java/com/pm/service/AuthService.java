package com.pm.service;

import com.pm.model.Role;
import com.pm.model.User;
import com.pm.repo.UserRepository;
import com.pm.security.JwtService;
import com.pm.security.Tokens;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final MailService mail;
    private final WorkspaceService workspaceService;
    private final String frontendUrl;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, MailService mail,
                       WorkspaceService workspaceService, @Value("${app.frontend-url}") String frontendUrl) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.mail = mail;
        this.workspaceService = workspaceService;
        this.frontendUrl = frontendUrl;
    }

    public static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public Map<String, Object> register(String name, String email, String password) {
        String address = normalize(email);
        if (users.existsByEmail(address)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        User user = new User();
        user.name = name.trim();
        user.email = address;
        user.passwordHash = encoder.encode(password);
        users.save(user);
        workspaceService.create(user, user.name + "'s Workspace", null, Role.ADMIN);
        mail.send(user.email, "Welcome to Project Management",
                "Hi " + user.name + ",\n\nYour account is ready. Sign in at " + frontendUrl);
        return session(user);
    }

    public Map<String, Object> login(String email, String password) {
        User user = users.findByEmail(normalize(email))
                .filter(u -> encoder.matches(password, u.passwordHash))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Wrong email or password"));
        return session(user);
    }

    /** Signs the user out on every device. */
    public void logout(User user) {
        user.tokenVersion++;
        users.save(user);
    }

    public void forgotPassword(String email) {
        users.findByEmail(normalize(email)).ifPresent(user -> {
            String token = Tokens.random();
            user.resetTokenHash = Tokens.hash(token);
            user.resetExpiresAt = Instant.now().plus(Duration.ofMinutes(30));
            users.save(user);
            mail.send(user.email, "Reset your password",
                    "Use this link within 30 minutes:\n" + frontendUrl + "/?reset=" + token
                            + "\n\nIf you did not ask for this, ignore this email.");
        });
    }

    public void resetPassword(String token, String password) {
        User user = users.findByResetTokenHash(Tokens.hash(token))
                .filter(u -> u.resetExpiresAt != null && u.resetExpiresAt.isAfter(Instant.now()))
                .orElseThrow(() -> ApiException.badRequest("This reset link is invalid or has expired"));
        user.passwordHash = encoder.encode(password);
        user.resetTokenHash = null;
        user.resetExpiresAt = null;
        user.tokenVersion++;
        users.save(user);
        mail.send(user.email, "Your password was changed",
                "Your password was just changed. If this was not you, reset it again at once.");
    }

    private Map<String, Object> session(User user) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", jwt.create(user));
        body.put("user", ViewService.user(user));
        return body;
    }
}
