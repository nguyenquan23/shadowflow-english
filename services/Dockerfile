# Multi-stage Dockerfile for ShadowFlow Go gRPC Microservices & API Gateway
FROM golang:1.23-alpine AS builder

ARG SERVICE_NAME

RUN apk add --no-cache protobuf protobuf-dev git

RUN go install google.golang.org/protobuf/cmd/protoc-gen-go@v1.35.1 && \
    go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@v1.5.1

WORKDIR /workspace

COPY proto ./proto
COPY services ./services

WORKDIR /workspace/services

RUN mkdir -p gen && \
    protoc -I ../proto \
      --go_out=gen --go_opt=paths=source_relative \
      --go-grpc_out=gen --go-grpc_opt=paths=source_relative \
      lesson/v1/lesson.proto \
      recording/v1/recording.proto

RUN go mod tidy && \
    go test ./... && \
    CGO_ENABLED=0 GOOS=linux go build -o /out/server ./${SERVICE_NAME}/cmd/server

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=builder /out/server /app/server
ENTRYPOINT ["/app/server"]
