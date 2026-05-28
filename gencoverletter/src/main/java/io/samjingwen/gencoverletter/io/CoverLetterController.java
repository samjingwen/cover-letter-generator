package io.samjingwen.gencoverletter.io;

import io.samjingwen.gencoverletter.core.CoverLetterGenerator;
import io.samjingwen.gencoverletter.core.PDFTextExtractor;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/cover-letter")
@CrossOrigin(origins = "*")
public class CoverLetterController {

  private final PDFTextExtractor pdfTextExtractor;
  private final CoverLetterGenerator coverLetterGenerator;

  @PostMapping(
      value = "/generate/stream",
      consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
      produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public Flux<ServerSentEvent<Map<String, String>>> generateCoverLetter(
      @RequestPart("resume") FilePart resume,
      @RequestPart("jobDescription") String jobDescription) {
    return validateJobDescription(jobDescription)
        .flatMapMany(
            validJobDescription ->
                pdfTextExtractor
                    .extractText(resume)
                    .flatMapMany(
                        resumeText ->
                            coverLetterGenerator.generate(resumeText, validJobDescription)))
        .map(
            chunk ->
                ServerSentEvent.<Map<String, String>>builder().data(Map.of("text", chunk)).build());
  }

  private Mono<String> validateJobDescription(String jobDescription) {
    if (jobDescription == null || jobDescription.isBlank()) {
      return Mono.error(new IllegalArgumentException("Job description is required"));
    }

    return Mono.just(jobDescription.trim());
  }
}
