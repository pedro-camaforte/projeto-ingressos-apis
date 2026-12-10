// Cliente Node: pede o mesmo layout N vezes por REST/JSON e por gRPC.
//   node bench.ts [chamadas] [paralelas]
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { fileURLToPath } from 'node:url';

const N = Number(process.argv[2] ?? 2000);
const PARALLEL = Number(process.argv[3] ?? 50);

const protoPath = fileURLToPath(new URL('../../../proto/venues.proto', import.meta.url));
const def = protoLoader.loadSync(protoPath, { keepCase: false });
const pkg = grpc.loadPackageDefinition(def) as any;
const client = new pkg.venues.v1.VenuesService('localhost:4002', grpc.credentials.createInsecure(), {
  'grpc.max_receive_message_length': 64 << 20,
});

type Call = () => Promise<number>; // devolve a quantidade de assentos recebidos

const rest = (encoding: string): Call => async () => {
  const res = await fetch('http://localhost:4001/venues/allianz-parque/layout', {
    headers: { 'accept-encoding': encoding },
  });
  const layout = await res.json();
  return layout.seats.length;
};

const grpcCall: Call = () =>
  new Promise((resolve, reject) =>
    client.GetLayout({ venueId: 'allianz-parque' }, (err: Error | null, layout: any) =>
      err ? reject(err) : resolve(layout.seats.length),
    ),
  );

async function run(call: Call, parallel: number) {
  let next = 0;
  const start = performance.now();
  const worker = async () => {
    while (next < N) {
      next++;
      await call();
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  const ms = performance.now() - start;
  return { total: (ms / 1000).toFixed(1) + ' s', porChamada: (ms / N).toFixed(1) + ' ms', porSegundo: Math.round(N / (ms / 1000)) };
}

await grpcCall(); // aquece as conexões
await rest('identity')();

const cases: [string, Call][] = [
  ['REST + JSON', rest('identity')],
  ['REST + JSON + gzip', rest('gzip')],
  ['gRPC + Protobuf', grpcCall],
];

for (const parallel of [1, PARALLEL]) {
  console.log(`\n${N} chamadas, ${parallel === 1 ? 'uma por vez' : `${parallel} ao mesmo tempo`}`);
  const rows: Record<string, unknown> = {};
  for (const [name, call] of cases) rows[name] = await run(call, parallel);
  console.table(rows);
}
client.close();
