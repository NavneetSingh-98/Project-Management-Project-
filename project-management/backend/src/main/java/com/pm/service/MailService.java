package com.pm.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MailService {
    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender sender;
    private final String from;
    private final String brevoKey;
    private final String brevoUrl;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public MailService(JavaMailSender sender,
                       @Value("${app.mail-from}") String from,
                       @Value("${app.brevo-api-key:}") String brevoKey,
                       @Value("${app.brevo-url:https://api.brevo.com/v3/smtp/email}") String brevoUrl) {
        this.sender = sender;
        this.from = from.trim();
        this.brevoKey = brevoKey.trim();
        this.brevoUrl = brevoUrl;
        log.info("Email is sent through {}", this.brevoKey.isEmpty() ? "SMTP" : "Brevo");
    }

    /** Plain-text email, sent in the background so a broken mail server never fails the request. */
    @Async
    public void send(String to, String subject, String text) {
        deliver(to, subject, text, null);
    }

    /** Waits for the result. Returns false if the email could not be sent. */
    public boolean deliver(String to, String subject, String text, String html) {
        String cleanSubject = subject.replaceAll("[\\r\\n]+", " ");
        return brevoKey.isEmpty()
                ? deliverWithSmtp(to, cleanSubject, text, html)
                : deliverWithBrevo(to, cleanSubject, text, html);
    }

    private boolean deliverWithSmtp(String to, String subject, String text, String html) {
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, html != null, "UTF-8");
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);
            if (html == null) {
                helper.setText(text);
            } else {
                helper.setText(text, html);
            }
            sender.send(message);
            log.info("Sent '{}' to {}", subject, to);
            return true;
        } catch (MailException | MessagingException e) {
            log.error("Could not send '{}' to {}: {}", subject, to, e.getMessage());
            return false;
        }
    }

    /** Brevo's HTTPS API, which also works on hosts that block SMTP ports. */
    private boolean deliverWithBrevo(String to, String subject, String text, String html) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("sender", Map.of("name", "Project Management", "email", from));
        body.put("to", List.of(Map.of("email", to)));
        body.put("subject", subject);
        body.put("textContent", text);
        if (html != null) {
            body.put("htmlContent", html);
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(brevoUrl))
                    .timeout(Duration.ofSeconds(10))
                    .header("api-key", brevoKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 == 2) {
                log.info("Sent '{}' to {} through Brevo", subject, to);
                return true;
            }
            log.error("Brevo rejected '{}' to {}: {} {}", subject, to, response.statusCode(), response.body());
        } catch (JsonProcessingException e) {
            log.error("Could not build '{}' to {}: {}", subject, to, e.getMessage());
        } catch (IOException e) {
            log.error("Could not reach Brevo for '{}' to {}: {}", subject, to, e.toString());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (IllegalArgumentException e) {
            log.error("Brevo settings are invalid. Check BREVO_API_KEY.");
        }
        return false;
    }
}
