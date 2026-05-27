package io.samjingwen.gencoverletter.core;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Component
public class PDFTextExtractor {

  public Mono<String> extractText(FilePart filePart) {
    return validatePdf(filePart)
        .then(readBytes(filePart))
        .flatMap(this::extractText)
        .map(String::trim)
        .filter(text -> !text.isBlank())
        .switchIfEmpty(
            Mono.error(new IllegalArgumentException("Could not extract text from resume PDF")));
  }

  private Mono<Void> validatePdf(FilePart filePart) {
    if (filePart == null) {
      return Mono.error(new IllegalArgumentException("Resume PDF is required"));
    }

    String filename = filePart.filename();
    if (!filename.toLowerCase().endsWith(".pdf")) {
      return Mono.error(new IllegalArgumentException("A valid resume PDF is required"));
    }

    return Mono.empty();
  }

  private Mono<byte[]> readBytes(FilePart filePart) {
    return DataBufferUtils.join(filePart.content())
        .map(
            dataBuffer -> {
              try {
                byte[] bytes = new byte[dataBuffer.readableByteCount()];
                dataBuffer.read(bytes);
                return bytes;
              } finally {
                DataBufferUtils.release(dataBuffer);
              }
            });
  }

  private Mono<String> extractText(byte[] bytes) {
    return Mono.fromCallable(
            () -> {
              try (PDDocument document = Loader.loadPDF(bytes)) {
                return new PDFTextStripper().getText(document);
              }
            })
        .subscribeOn(Schedulers.boundedElastic())
        .onErrorMap(
            error -> new IllegalArgumentException("Failed to extract text from PDF", error));
  }
}
