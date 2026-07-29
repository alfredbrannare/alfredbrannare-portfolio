# syntax=docker/dockerfile:1

FROM eclipse-temurin:25-jdk AS build
WORKDIR /build

# Dependency layer: only re-resolves when the wrapper or pom.xml change.
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -B dependency:go-offline -P '!local'

COPY src ./src
# -P '!local' disables the git-build-hook profile: it is activeByDefault and
# needs a .git directory, which is not in the build context.
RUN ./mvnw -B clean package -DskipTests -P '!local'


FROM eclipse-temurin:25-jre
WORKDIR /app

RUN groupadd --system --gid 1001 app \
 && useradd --system --uid 1001 --gid app --no-create-home app

COPY --from=build --chown=app:app /build/target/*.jar /app/app.jar

USER app
EXPOSE 8080

# Heap/JVM flags come from JAVA_TOOL_OPTIONS in compose, not from this image.
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
