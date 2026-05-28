package io.samjingwen.gencoverletter.core;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Slf4j
@Service
@RequiredArgsConstructor
public class CoverLetterGenerator {

  private final ChatClient chatClient;

  public Flux<String> generate(String resumeText, String jobDescription) {
    return chatClient.prompt().user(buildPrompt(resumeText, jobDescription)).stream().content();
  }

  private String buildPrompt(String resumeText, String jobDescription) {
    return """
                You are an expert career coach and cover letter writer.

                Generate a concise, professional cover letter based on the resume and job description below.

                Requirements:
                - Use a natural human tone.
                - Do not invent experience that is not supported by the resume.
                - Tailor the cover letter to the job description.
                - Highlight the most relevant projects, skills, and impact.
                - Keep it under 400 words.
                - If the candidate name is available in the resume, sign off with that name.
                - If the candidate name is not available, end with "Sincerely," only.
                - Do not include placeholders like [Company Name], [Your Name], or [Date].
                - Return only the cover letter.

                Resume:
                %s

                Job Description:
                %s
                """
        .formatted(resumeText, jobDescription);
  }
}
