FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /build
ENV MAVEN_OPTS="-Xmx384m"
COPY pom.xml .
RUN mvn -B -q dependency:go-offline || true
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build /build/target/*.jar app.jar

EXPOSE 8084

ENTRYPOINT ["java", "-Xms96m", "-Xmx300m", "-XX:+UseSerialGC", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
