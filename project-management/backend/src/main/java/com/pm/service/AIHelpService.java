
package com.pm.service;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class AIHelpService {

    private final RestClient restClient;

    // Reuse your existing Gemini configuration
    @Value("${gemini.api-key:}")
    private String apiKey;

    @Value("${gemini.model:gemini-3.5-flash-lite}")
    private String model;

    public AIHelpService(RestClient.Builder builder) {
        this.restClient = builder.build();
    }

    public String generateSuggestion(
            String taskTitle,
            String taskDescription,
            String problem,
            List<String> previousSolutions
    ) {

        if (apiKey == null || apiKey.isBlank()) {
            return "Gemini API key is missing. Check GEMINI_API_KEY in your backend environment.";
        }

        String previous = previousSolutions == null || previousSolutions.isEmpty()
                ? "No previous solutions are available."
                : String.join("\n\n", previousSolutions);

        String prompt = """
                You are an expert technical assistant inside a project management application.

                Help the developer troubleshoot the following problem.

                Task:
                %s

                Task description:
                %s

                Reported problem:
                %s

                Previous team solutions:
                %s

                Instructions:
                1. Explain the likely cause.
                2. Give step-by-step troubleshooting instructions.
                3. Include relevant Java, Spring Boot, React, MongoDB or deployment advice.
                4. Provide practical examples where useful.
                5. Never claim that you tested or modified the project.
                6. Mention missing information when necessary.
                7. Keep the answer clear and actionable.
                """.formatted(
                    taskTitle,
                    taskDescription == null ? "Not provided" : taskDescription,
                    problem,
                    previous
                );

        try {
            JsonNode response = restClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("generativelanguage.googleapis.com")
                            .path("/v1beta/models/{model}:generateContent")
                            .queryParam("key", apiKey)
                            .build(model))
                    .body(Map.of(
                            "contents", List.of(
                                    Map.of(
                                            "parts", List.of(
                                                    Map.of("text", prompt)
                                            )
                                    )
                            )
                    ))
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                return "AI could not generate a suggestion. Please try again.";
            }

            JsonNode text = response.path("candidates")
                    .path(0)
                    .path("content")
                    .path("parts")
                    .path(0)
                    .path("text");

            if (text.isMissingNode() || text.asText().isBlank()) {
                return "AI could not generate a suggestion. Please try again.";
            }

            return text.asText();

        } catch (RestClientException exception) {
            return "Gemini could not be reached. Please check your API key, model name, API access and network connection.";
        }
    }
}
