package main

// Cliente em Go, para comparar com o cliente Node:  go run . bench [chamadas] [paralelas]

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"sync"
	"sync/atomic"
	"time"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	venuesv1 "venues-bench/gen/venuesv1"
)

func bench(args []string) {
	n, parallel := 2000, 50
	if len(args) > 0 {
		n, _ = strconv.Atoi(args[0])
	}
	if len(args) > 1 {
		parallel, _ = strconv.Atoi(args[1])
	}

	httpc := &http.Client{Transport: &http.Transport{MaxIdleConnsPerHost: 100, DisableCompression: true}}
	restCall := func() error {
		res, err := httpc.Get("http://localhost:4001/venues/allianz-parque/layout")
		if err != nil {
			return err
		}
		defer res.Body.Close()
		var l Layout
		return json.NewDecoder(res.Body).Decode(&l)
	}

	conn, err := grpc.NewClient("localhost:4002", grpc.WithTransportCredentials(insecure.NewCredentials()),
		grpc.WithDefaultCallOptions(grpc.MaxCallRecvMsgSize(64<<20)))
	if err != nil {
		panic(err)
	}
	defer conn.Close()
	gc := venuesv1.NewVenuesServiceClient(conn)
	grpcCall := func() error {
		_, err := gc.GetLayout(context.Background(), &venuesv1.GetLayoutRequest{VenueId: "allianz-parque"})
		return err
	}

	if restCall() != nil || grpcCall() != nil {
		fmt.Println("Os servidores não estão no ar. Em outro terminal, nesta pasta, rode:  go run .")
		os.Exit(1)
	}
	for _, p := range []int{1, parallel} {
		fmt.Printf("\n%d chamadas, %d ao mesmo tempo (cliente Go)\n", n, p)
		for _, c := range []struct {
			name string
			call func() error
		}{{"REST + JSON", restCall}, {"gRPC + Protobuf", grpcCall}} {
			var next int64
			var wg sync.WaitGroup
			start := time.Now()
			for w := 0; w < p; w++ {
				wg.Add(1)
				go func() {
					defer wg.Done()
					for atomic.AddInt64(&next, 1) <= int64(n) {
						if err := c.call(); err != nil {
							panic(err)
						}
					}
				}()
			}
			wg.Wait()
			d := time.Since(start)
			fmt.Printf("  %-16s %6.1f s   %5.1f ms/chamada   %4.0f/s\n", c.name, d.Seconds(),
				float64(d.Milliseconds())/float64(n), float64(n)/d.Seconds())
		}
	}
}
