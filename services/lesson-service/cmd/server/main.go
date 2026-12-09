package main

import (
	"context"
	"log/slog"
	"net"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"google.golang.org/grpc"
	"google.golang.org/grpc/reflection"

	lessonv1 "shadowflow/gen/lesson/v1"
	"shadowflow/lesson-service/internal/repository/postgres"
	grpctransport "shadowflow/lesson-service/internal/transport/grpc"
	"shadowflow/lesson-service/internal/usecase"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	port := getEnv("GRPC_PORT", "50051")
	dbURL := getEnv("DATABASE_URL", "postgres://shadowflow:shadowflow@localhost:5432/shadowflow?sslmode=disable")

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := connectPostgresWithRetry(ctx, dbURL, 10)
	if err != nil {
		logger.Error("failed to connect postgres", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	repo := postgres.NewLessonRepository(pool)
	uc := usecase.NewLessonUsecase(repo)
	grpcServer := grpc.NewServer()
	lessonv1.RegisterLessonServiceServer(grpcServer, grpctransport.NewServer(uc))
	reflection.Register(grpcServer)

	lis, err := net.Listen("tcp", ":"+port)
	if err != nil {
		logger.Error("failed to listen", "port", port, "error", err)
		os.Exit(1)
	}

	go func() {
		<-ctx.Done()
		logger.Info("shutting down lesson-service gRPC server")
		grpcServer.GracefulStop()
	}()

	logger.Info("lesson-service gRPC listening", "port", port)
	if err := grpcServer.Serve(lis); err != nil {
		logger.Error("gRPC serve error", "error", err)
		os.Exit(1)
	}
}

func connectPostgresWithRetry(ctx context.Context, dbURL string, attempts int) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		return nil, err
	}
	// SimpleProtocol avoids prepared-statement conflicts on Supabase PgBouncer Transaction Pooler (port 6543).
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	cfg.MaxConns = 10
	cfg.MinConns = 1

	var lastErr error
	for i := 1; i <= attempts; i++ {
		pool, err := pgxpool.NewWithConfig(ctx, cfg)
		if err == nil {
			if pingErr := pool.Ping(ctx); pingErr == nil {
				return pool, nil
			} else {
				pool.Close()
				err = pingErr
			}
		}
		lastErr = err
		slog.Warn("waiting for postgres", "attempt", i, "error", err)
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(2 * time.Second):
		}
	}
	return nil, lastErr
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
