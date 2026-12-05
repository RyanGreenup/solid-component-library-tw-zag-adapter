// oxlint-disable no-magic-numbers -- the profile is a table of sample counts

/** A made-up CPU profile of a Go web server, for the flame graph stories. */
import type { FlameFrame } from "@ryangreenup/zag-framework-adapter-flamechart";

import { foldedToFrame } from "@ryangreenup/zag-framework-adapter-flamechart";

type Stack = readonly [frames: readonly string[], samples: number];

// One sample stands for 10 ms
const SAMPLE_NS = 1e7;

const CONN = ["runtime.goexit", "net/http.(*conn).serve"];
const SERVER = [
  ...CONN,
  "net/http.serverHandler.ServeHTTP",
  "net/http.(*ServeMux).ServeHTTP",
  "net/http.HandlerFunc.ServeHTTP",
  "main.handleRequest",
];
const DATABASE = [
  ...SERVER,
  "main.queryDb",
  "database/sql.(*DB).QueryContext",
  "database/sql.(*DB).queryDC",
];
const POSTGRES = [...DATABASE, "github.com/lib/pq.(*conn).query"];
const TEMPLATE = [
  ...SERVER,
  "main.render",
  "html/template.(*Template).Execute",
  "text/template.(*Template).execute",
  "text/template.(*state).walk",
];
const GC = [
  "runtime.goexit",
  "runtime.gcBgMarkWorker",
  "runtime.gcBgMarkWorker.func2",
  "runtime.systemstack",
  "runtime.gcDrain",
];
const JWT = [
  ...SERVER,
  "main.authenticate",
  "github.com/golang-jwt/jwt/v5.(*Parser).ParseWithClaims",
];
const CONFIG = [
  "runtime.goexit",
  "runtime.main",
  "main.main",
  "main.loadConfig",
];

const CPU_STACKS: readonly Stack[] = [
  [
    [
      ...POSTGRES,
      "github.com/lib/pq.(*conn).recv1",
      "bufio.(*Reader).Read",
      "net.(*conn).Read",
      "internal/poll.(*FD).Read",
      "syscall.Syscall",
    ],
    412,
  ],
  [
    [
      ...POSTGRES,
      "github.com/lib/pq.(*conn).recv1",
      "github.com/lib/pq.(*readBuf).string",
    ],
    21,
  ],
  [
    [
      ...POSTGRES,
      "github.com/lib/pq.(*conn).send",
      "net.(*conn).Write",
      "internal/poll.(*FD).Write",
      "syscall.Syscall",
    ],
    96,
  ],
  [
    [
      ...DATABASE,
      "database/sql.(*Rows).Next",
      "github.com/lib/pq.(*rows).Next",
      "github.com/lib/pq.decode",
      "strconv.ParseInt",
    ],
    58,
  ],
  [
    [
      ...SERVER,
      "main.queryDb",
      "main.scanRows",
      "database/sql.convertAssign",
      "reflect.Value.Set",
    ],
    37,
  ],
  [[...SERVER, "main.queryDb"], 6],
  [
    [
      ...TEMPLATE,
      "text/template.(*state).walkRange",
      "text/template.(*state).walk",
      "text/template.(*state).evalPipeline",
      "text/template.(*state).evalCommand",
      "text/template.(*state).evalField",
      "reflect.Value.Call",
    ],
    120,
  ],
  [
    [
      ...TEMPLATE,
      "text/template.(*state).walkRange",
      "text/template.(*state).walk",
      "html/template.htmlEscaper",
      "strings.(*Builder).WriteString",
    ],
    64,
  ],
  [
    [
      ...TEMPLATE,
      "text/template.(*state).evalPipeline",
      "text/template.(*state).evalCommand",
      "text/template.(*state).evalField",
      "reflect.Value.MethodByName",
    ],
    27,
  ],
  [
    [
      ...SERVER,
      "main.render",
      "encoding/json.Marshal",
      "encoding/json.(*encodeState).marshal",
      "encoding/json.(*encodeState).reflectValue",
      "encoding/json.structEncoder.encode",
      "encoding/json.stringEncoder",
      "encoding/json.appendString",
    ],
    88,
  ],
  [[...JWT, "crypto/sha256.Sum256", "crypto/sha256.block"], 45],
  [[...JWT, "encoding/base64.(*Encoding).DecodeString"], 18],
  [[...SERVER], 15],
  [
    [
      ...CONN,
      "net/http.(*conn).readRequest",
      "net/http.readRequest",
      "net/textproto.(*Reader).ReadMIMEHeader",
    ],
    33,
  ],
  [
    [
      ...CONN,
      "net/http.(*response).finishRequest",
      "bufio.(*Writer).Flush",
      "net.(*conn).Write",
      "internal/poll.(*FD).Write",
      "syscall.Syscall",
    ],
    52,
  ],
  [[...CONFIG, "os.ReadFile", "syscall.Syscall"], 9],
  [
    [
      ...CONFIG,
      "gopkg.in/yaml.v3.Unmarshal",
      "gopkg.in/yaml.v3.(*parser).parse",
    ],
    14,
  ],
  [[...GC, "runtime.scanobject"], 140],
  [[...GC, "runtime.markroot", "runtime.scanstack"], 30],
  [
    [
      "runtime.mcall",
      "runtime.park_m",
      "runtime.schedule",
      "runtime.findRunnable",
      "runtime.netpoll",
      "runtime.epollwait",
    ],
    75,
  ],
  [
    [
      "runtime.mstart",
      "runtime.mstart0",
      "runtime.mstart1",
      "runtime.sysmon",
      "runtime.usleep",
    ],
    22,
  ],
];

// How much each kind of work changed in the "after" profile
const CHANGES: readonly (readonly [part: string, factor: number])[] = [
  ["recv1", 0.4],
  ["encoding/json", 2.1],
  ["gcBgMarkWorker", 1.5],
];

const changeOf = (frames: readonly string[]): number =>
  CHANGES.find(([part]) => frames.some((frame) => frame.includes(part)))?.[1] ??
  1;

// The "after" profile: faster database reads, slower JSON, more garbage
// collection, and a cache lookup that is new
const COMPARISON_STACKS: readonly Stack[] = [
  ...CPU_STACKS.map(([frames, samples]): Stack => [
    frames,
    Math.round(samples * changeOf(frames)),
  ]),
  [[...SERVER, "main.cacheLookup", "sync.(*Map).Load"], 40],
];

const toFolded = (stacks: readonly Stack[], scale: number): string =>
  stacks
    .map(([frames, samples]) => `${frames.join(";")} ${samples * scale}`)
    .join("\n");

/** The CPU profile as folded stacks, in nanoseconds. */
const CPU_FOLDED: string = toFolded(CPU_STACKS, SAMPLE_NS);

/** A few stacks in sample counts, as an example for the paste dialog. */
const EXAMPLE_FOLDED: string = toFolded(CPU_STACKS.slice(0, 6), 1);

/** The CPU profile. */
const CPU_PROFILE: FlameFrame = foldedToFrame({
  baseline: CPU_FOLDED,
  unit: "ns",
});

/** The CPU profile against a later one, as a diff. */
const DIFF_PROFILE: FlameFrame = foldedToFrame({
  baseline: CPU_FOLDED,
  comparison: toFolded(COMPARISON_STACKS, SAMPLE_NS),
  unit: "ns",
});

export { CPU_FOLDED, CPU_PROFILE, DIFF_PROFILE, EXAMPLE_FOLDED };
