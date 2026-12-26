package com.pm.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiTaskController {

    private static final Logger log = LoggerFactory.getLogger(AiTaskController.class);

    private final RestClient client = RestClient.create("https://generativelanguage.googleapis.com");
    private final ObjectMapper mapper = new ObjectMapper();

    @Value("${gemini.api-key}")
    private String apiKey;

    @Value("${gemini.model}")
    private String model;

    record GoalRequest(String goal) {}

    @PostMapping("/tasks")
    public JsonNode generate(@RequestBody GoalRequest request) {
        String goal = request.goal();
        if (goal == null || goal.isBlank() || goal.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a goal under 500 characters");
        }

        String prompt = """
                Break this software goal into 5 tasks. Return only a JSON array of objects with:
                title, description,
                type (TASK, BUG, FEATURE, IMPROVEMENT or OTHER),
                priority (LOW, MEDIUM or HIGH).
                Goal: %s
                """.formatted(goal);

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("responseMimeType", "application/json"));

        try {
            JsonNode response = client.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

            String json = response.path("candidates").path(0)
                    .path("content").path("parts").path(0)
                    .path("text").asText();

            return mapper.readTree(json);
        } catch (Exception e) {
            log.error("Gemini request failed", e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI generation failed. Try again.");
        }
    }
}