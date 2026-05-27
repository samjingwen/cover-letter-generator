package io.samjingwen.gencoverletter.io;

import io.samjingwen.gencoverletter.core.CoverLetterGenerator;
import io.samjingwen.gencoverletter.core.PDFTextExtractor;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/cover-letter")
public class CoverLetterController {

  private final PDFTextExtractor pdfTextExtractor;
  private final CoverLetterGenerator coverLetterGenerator;

  @PostMapping(
      value = "/generate/stream",
      consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
      produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public Flux<String> generateCoverLetter(
      @RequestPart("resume") FilePart resume,
      @RequestPart("jobDescription") String jobDescription) {
    return validateJobDescription(jobDescription)
        .flatMapMany(
            validJobDescription ->
                pdfTextExtractor
                    .extractText(resume)
                    .flatMapMany(
                        resumeText ->
                            coverLetterGenerator.generate(
                                resumeText, validJobDescription)));
  }

  private Mono<String> validateJobDescription(String jobDescription) {
    if (jobDescription == null || jobDescription.isBlank()) {
      return Mono.error(new IllegalArgumentException("Job description is required"));
    }

    return Mono.just(jobDescription.trim());
  }
}
