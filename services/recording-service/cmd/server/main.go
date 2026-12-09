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

	recordingv1 "shadowflow/gen/recording/v1"
	"shadowflow/recording-service/internal/domain"
	"shadowflow/recording-service/internal/repository/postgres"
	"shadowflow/recording-service/internal/storage/local"
	supabasestorage "shadowflow/recording-service/internal/storage/supabase"
	grpctransport "shadowflow/recording-service/internal/transport/grpc"
	"shadowflow/recording-service/internal/usecase"
)

const maxGRPCMessageBytes = 32 * 1024 * 1024 // 32MB for audio uploads

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	port := getEnv("GRPC_PORT", "50052")
	dbURL := getEnv("DATABASE_URL", "postgres://shadowflow:shadowflow@localhost:5432/shadowflow?sslmode=disable")
	storageDir := getEnv("AUDIO_STORAGE_DIR", "/data/recordings")
	supabaseURL := os.Getenv("SUPABASE_URL")
	supabaseServiceKey := os.Getenv("SUPABASE_SERVICE_ROLE_KEY")
	supabaseBucket := getEnv("SUPABASE_STORAGE_BUCKET", "recordings")

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := connectPostgresWithRetry(ctx, dbURL, 10)
	if err != nil {
		logger.Error("failed to connect postgres", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	var audioStore domain.AudioStorage
	if supabaseURL != "" && supabaseServiceKey != "" {
		audioStore = supabasestorage.NewSupabaseAudioStorage(supabaseURL, supabaseServiceKey, supabaseBucket)
		logger.Info("using Supabase Storage for audio recordings", "bucket", supabaseBucket)
	} else {
		localStore, err := local.NewLocalAudioStorage(storageDir)
		if err != nil {
			logger.Error("failed to init local audio storage", "error", err)
			os.Exit(1)
		}
		audioStore = localStore
		logger.Info("using local disk storage for audio recordings", "dir", storageDir)
	}

	repo := postgres.NewRecordingRepository(pool)
	uc := usecase.NewRecordingUsecase(repo, audioStore)
	grpcServer := grpc.NewServer(
		grpc.MaxRecvMsgSize(maxGRPCMessageBytes),
		grpc.MaxSendMsgSize(maxGRPCMessageBytes),
	)
	recordingv1.RegisterRecordingServiceServer(grpcServer, grpctransport.NewServer(uc))
	reflection.Register(grpcServer)

	lis, err := net.Listen("tcp", ":"+port)
	if err != nil {
		logger.Error("failed to listen", "port", port, "error", err)
		os.Exit(1)
	}

	go func() {
		<-ctx.Done()
		logger.Info("shutting down recording-service gRPC server")
		grpcServer.GracefulStop()
	}()

	logger.Info("recording-service gRPC listening", "port", port)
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
