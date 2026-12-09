#!/bin/sh
set -eu

export GRPC_PORT="50051"
/app/lesson-service &
LESSON_PID=$!

export GRPC_PORT="50052"
/app/recording-service &
RECORDING_PID=$!

trap 'kill -TERM $LESSON_PID $RECORDING_PID 2>/dev/null || true; exit 0' INT TERM

sleep 1

export LESSON_GRPC_ADDR="127.0.0.1:50051"
export RECORDING_GRPC_ADDR="127.0.0.1:50052"
exec /app/api-gateway
