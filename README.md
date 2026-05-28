# Cover Letter Generator

Generate tailored cover letters from a resume PDF and job description using a streaming AI backend.

![Cover Letter Generator Demo](./demo.gif)

## Project Structure

- `gencoverletter/` — Spring Boot (Java 21) backend API
- `web-app/` — Angular frontend app

## Tech Stack

### Backend (`gencoverletter`)
- Java 21
- Spring Boot 3.5
- Spring WebFlux
- Spring AI (OpenAI-compatible chat API)
- Apache PDFBox (resume PDF text extraction)

### Frontend (`web-app`)
- Angular 21
- RxJS

## Features

- Upload resume as PDF
- Enter job description
- Server extracts resume text
- AI generates a tailored cover letter
- Streaming response (SSE) for progressive UI updates

## Prerequisites

- Java 21
- Node.js + npm (project uses `npm@10.9.2`)
- An OpenAI-compatible chat endpoint running locally (default: `http://localhost:8081`)

## Configuration

Backend config is in:

- `gencoverletter/src/main/resources/application.properties`

Current defaults:
- Backend port: `8080`
- AI base URL: `http://localhost:8081`

If needed, update these values for your environment.

## Run Backend

```bash
cd gencoverletter
./gradlew bootRun
