package client

import (
	"fmt"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	lessonv1 "shadowflow/gen/lesson/v1"
	recordingv1 "shadowflow/gen/recording/v1"
)

const maxMsgBytes = 32 * 1024 * 1024

type ServiceClients struct {
	Lesson    lessonv1.LessonServiceClient
	Recording recordingv1.RecordingServiceClient
	conns     []*grpc.ClientConn
}

func DialAll(lessonAddr, recordingAddr string) (*ServiceClients, error) {
	opts := []grpc.DialOption{
		grpc.WithTransportCredentials(insecure.NewCredentials()),
		grpc.WithDefaultCallOptions(
			grpc.MaxCallRecvMsgSize(maxMsgBytes),
			grpc.MaxCallSendMsgSize(maxMsgBytes),
		),
	}

	lessonConn, err := grpc.NewClient(lessonAddr, opts...)
	if err != nil {
		return nil, fmt.Errorf("dial lesson-service: %w", err)
	}

	recordingConn, err := grpc.NewClient(recordingAddr, opts...)
	if err != nil {
		_ = lessonConn.Close()
		return nil, fmt.Errorf("dial recording-service: %w", err)
	}

	return &ServiceClients{
		Lesson:    lessonv1.NewLessonServiceClient(lessonConn),
		Recording: recordingv1.NewRecordingServiceClient(recordingConn),
		conns:     []*grpc.ClientConn{lessonConn, recordingConn},
	}, nil
}

func (c *ServiceClients) Close() {
	for _, conn := range c.conns {
		_ = conn.Close()
	}
}
