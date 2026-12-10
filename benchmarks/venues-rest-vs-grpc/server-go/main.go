// Serviço de locais em Go: o mesmo layout servido em REST/JSON e em gRPC.
//
//	go run .           sobe REST na porta 4001 e gRPC na 4002
//	go run . sizes     mostra o tamanho de uma resposta em cada formato
//	go run . bench     mede as chamadas com um cliente em Go (servidor precisa estar no ar)
package main

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"strings"

	"google.golang.org/grpc"
	"google.golang.org/protobuf/proto"

	venuesv1 "venues-bench/gen/venuesv1"
)

// Mesmo formato do .proto, para o JSON ter os mesmos campos.
type Seat struct {
	ID         int32   `json:"id"`
	Sector     string  `json:"sector"`
	Row        string  `json:"row"`
	Number     int32   `json:"number"`
	Category   string  `json:"category"`
	X          float32 `json:"x"`
	Y          float32 `json:"y"`
	Accessible bool    `json:"accessible"`
}

type Layout struct {
	VenueID string `json:"venueId"`
	Name    string `json:"name"`
	Seats   []Seat `json:"seats"`
}

// buildLayout monta um estádio fictício: 8 setores, 25 fileiras por setor.
func buildLayout(seatsTotal int) Layout {
	sectors := []string{"Cadeira Inferior Leste", "Cadeira Inferior Oeste", "Cadeira Superior Leste",
		"Cadeira Superior Oeste", "Arquibancada Norte", "Arquibancada Sul", "Camarote", "Pista Premium"}
	categories := []string{"INTEIRA", "MEIA", "PCD"}
	perSector := seatsTotal / len(sectors)
	perRow := perSector / 25
	seats := make([]Seat, 0, seatsTotal)
	id := int32(1)
	for s, sector := range sectors {
		for i := 0; i < perSector; i++ {
			row := i / perRow
			num := i%perRow + 1
			cat := categories[0]
			if i%7 == 0 {
				cat = categories[1]
			}
			acc := i%50 == 0
			if acc {
				cat = categories[2]
			}
			seats = append(seats, Seat{
				ID: id, Sector: sector, Row: string(rune('A' + row)), Number: int32(num), Category: cat,
				X: float32(s*1000+num*12) + 0.5, Y: float32(row*14) + 0.25, Accessible: acc,
			})
			id++
		}
	}
	return Layout{VenueID: "allianz-parque", Name: "Allianz Parque", Seats: seats}
}

func toProto(l Layout) *venuesv1.Layout {
	out := &venuesv1.Layout{VenueId: l.VenueID, Name: l.Name, Seats: make([]*venuesv1.Seat, len(l.Seats))}
	for i, s := range l.Seats {
		out.Seats[i] = &venuesv1.Seat{Id: s.ID, Sector: s.Sector, Row: s.Row, Number: s.Number,
			Category: s.Category, X: s.X, Y: s.Y, Accessible: s.Accessible}
	}
	return out
}

type grpcServer struct {
	venuesv1.UnimplementedVenuesServiceServer
	layout *venuesv1.Layout
}

func (g *grpcServer) GetLayout(ctx context.Context, req *venuesv1.GetLayoutRequest) (*venuesv1.Layout, error) {
	return g.layout, nil
}

func main() {
	seats := 10000
	layout := buildLayout(seats)
	pb := toProto(layout)

	if len(os.Args) > 1 && os.Args[1] == "bench" {
		bench(os.Args[2:])
		return
	}

	if len(os.Args) > 1 && os.Args[1] == "sizes" {
		j, _ := json.Marshal(layout)
		var gz bytes.Buffer
		w := gzip.NewWriter(&gz)
		w.Write(j)
		w.Close()
		p, _ := proto.Marshal(pb)
		fmt.Printf("assentos: %d\nJSON: %d bytes\nJSON + gzip: %d bytes\nProtobuf: %d bytes\n", len(layout.Seats), len(j), gz.Len(), len(p))
		fmt.Printf("primeiro assento em JSON: %s\n", mustJSON(layout.Seats[0]))
		return
	}

	// REST: GET /venues/allianz-parque/layout (o JSON é gerado a cada pedido, como num serviço real)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /venues/{id}/layout", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			w.Header().Set("Content-Encoding", "gzip")
			gz := gzip.NewWriter(w)
			json.NewEncoder(gz).Encode(layout)
			gz.Close()
			return
		}
		json.NewEncoder(w).Encode(layout)
	})
	go func() {
		log.Println("REST na porta 4001")
		log.Fatal(http.ListenAndServe(":4001", mux))
	}()

	// gRPC: VenuesService/GetLayout (o Protobuf também é gerado a cada pedido)
	lis, err := net.Listen("tcp", ":4002")
	if err != nil {
		log.Fatal(err)
	}
	s := grpc.NewServer(grpc.MaxSendMsgSize(64 << 20))
	venuesv1.RegisterVenuesServiceServer(s, &grpcServer{layout: pb})
	log.Println("gRPC na porta 4002")
	log.Fatal(s.Serve(lis))
}

func mustJSON(v any) string {
	b, _ := json.Marshal(v)
	return string(b)
}
