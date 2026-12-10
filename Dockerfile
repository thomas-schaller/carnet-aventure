# syntax=docker/dockerfile:1
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./
COPY domaine-aventure ./domaine-aventure
COPY application-aventure ./application-aventure
COPY infrastructure-aventure ./infrastructure-aventure
COPY api-aventure ./api-aventure
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre-alpine
RUN apk add --no-cache curl && addgroup -g 10001 app && adduser -D -u 10001 -G app app && mkdir /data && chown app:app /data
WORKDIR /app
COPY --from=build /workspace/api-aventure/target/api-aventure-1.0.0-SNAPSHOT.jar app.jar
ENV SERVER_PORT=8081 SPRING_DATASOURCE_URL=jdbc:h2:file:/data/aventure GENERATEUR_MOTS_URL=http://generateur-mots:8080
USER 10001:10001
EXPOSE 8081
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 CMD curl -fsS http://localhost:8081/health || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
