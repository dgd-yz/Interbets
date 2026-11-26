FROM gradle:8.14-jdk21 AS build
WORKDIR /home/gradle/src
COPY settings.gradle.kts build.gradle.kts ./
RUN gradle dependencies --no-daemon -q > /dev/null 2>&1 || true
COPY src ./src
RUN gradle bootJar -x test --no-daemon

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir -p /data/uploads
# Fotos e escudos ficam em /data/uploads (volume do Docker / storage do Dokku).
ENV UPLOADS_DIR=/data/uploads \
    TZ=America/Sao_Paulo \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
COPY --from=build /home/gradle/src/build/libs/*.jar app.jar
COPY app.json /app/app.json
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
