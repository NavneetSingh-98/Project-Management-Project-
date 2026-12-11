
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

    private static final Logger log =
            LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender sender;
    private final String from;
    private final String brevoKey;
    private final String brevoUrl;

    private final ObjectMapper json = new ObjectMapper();

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public MailService(
            JavaMailSender sender,
            @Value("${app.mail-from}") String from,
            @Value("${app.brevo-api-key:}") String brevoKey,
            @Value("${app.brevo-url:https://api.brevo.com/v3/smtp/email}") String brevoUrl
    ) {

        this.sender = sender;
        this.from = from.trim();
        this.brevoKey = brevoKey.trim();
        this.brevoUrl = brevoUrl.trim();

        if (this.from.isBlank()) {
            throw new IllegalArgumentException(
                    "Mail sender address cannot be empty"
            );
        }

        if (!this.brevoKey.isEmpty()) {
            validateBrevoUrl(this.brevoUrl);
        }

        log.info(
                "Email is sent through {}",
                this.brevoKey.isEmpty() ? "SMTP" : "Brevo"
        );
    }

    /**
     * Sends a plain-text email asynchronously.
     */
    @Async
    public void send(String to, String subject, String text) {

        deliver(to, subject, text, null);
    }

    /**
     * Sends email and returns delivery submission status.
     */
    public boolean deliver(
            String to,
            String subject,
            String text,
            String html
    ) {

        if (to == null || to.isBlank()) {
            log.warn("Email not sent: recipient is empty");
            return false;
        }

        if (subject == null || subject.isBlank()) {
            log.warn("Email not sent: subject is empty");
            return false;
        }

        if (text == null && html == null) {
            log.warn("Email not sent: email content is empty");
            return false;
        }

        String cleanTo = to.trim();
        String cleanSubject = subject.replaceAll("[\\r\\n]+", " ");

        return brevoKey.isEmpty()
                ? deliverWithSmtp(cleanTo, cleanSubject, text, html)
                : deliverWithBrevo(cleanTo, cleanSubject, text, html);
    }

    /**
     * SMTP email delivery.
     */
    private boolean deliverWithSmtp(
            String to,
            String subject,
            String text,
            String html
    ) {

        try {

            MimeMessage message = sender.createMimeMessage();

            MimeMessageHelper helper =
                    new MimeMessageHelper(
                            message,
                            html != null,
                            "UTF-8"
                    );

            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);

            if (html == null) {
                helper.setText(text != null ? text : "");
            } else {
                helper.setText(text != null ? text : "", html);
            }

            sender.send(message);

            log.info("Email successfully submitted to {}", to);

            return true;

        } catch (MailException | MessagingException e) {

            log.error(
                    "Email delivery failed for {}: {}",
                    to,
                    e.getMessage()
            );

            return false;
        }
    }

    /**
     * Brevo HTTPS API email delivery.
     */
    private boolean deliverWithBrevo(
            String to,
            String subject,
            String text,
            String html
    ) {

        Map<String, Object> body = new LinkedHashMap<>();

        body.put(
                "sender",
                Map.of(
                        "name", "Project Management",
                        "email", from
                )
        );

        body.put(
                "to",
                List.of(
                        Map.of("email", to)
                )
        );

        body.put("subject", subject);

        if (text != null) {
            body.put("textContent", text);
        }

        if (html != null) {
            body.put("htmlContent", html);
        }

        try {

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(brevoUrl))
                    .timeout(Duration.ofSeconds(15))
                    .header("api-key", brevoKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    json.writeValueAsString(body)
                            )
                    )
                    .build();

            HttpResponse<String> response =
                    http.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

            if (response.statusCode() >= 200
                    && response.statusCode() < 300) {

                log.info(
                        "Email successfully submitted to {} through Brevo",
                        to
                );

                return true;
            }

            // Avoid logging recipient email or sensitive response details.
            log.error(
                    "Brevo email request failed. HTTP status: {}",
                    response.statusCode()
            );

        } catch (JsonProcessingException e) {

            log.error(
                    "Could not create Brevo email request: {}",
                    e.getMessage()
            );

        } catch (IOException e) {

            log.error(
                    "Could not connect to Brevo: {}",
                    e.getMessage()
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            log.error("Brevo email request interrupted");

        } catch (IllegalArgumentException e) {

            log.error("Invalid Brevo URL configuration");

        }

        return false;
    }

    private void validateBrevoUrl(String url) {

        URI uri = URI.create(url);

        if (!"https".equalsIgnoreCase(uri.getScheme())
                || uri.getHost() == null
                || !uri.getHost().equalsIgnoreCase("api.brevo.com")) {

            throw new IllegalArgumentException(
                    "Invalid Brevo API URL"
            );
        }
    }
}
