import { describe, expect, it } from "vitest";
import { timeFormatLocale, utcParse, utcFormat } from "d3-time-format";
import {
  canonicalizeCube,
  canonicalMember,
  codedRef,
  createCube,
  createCodedCoverageSource,
  createInMemoryProvider,
  describeCodedCoverageSource,
  describeQuerySource,
  executeCoverageQuery,
  executeQuery,
  integrateCubes,
  planCoverageQuery,
  planQuery,
  resolveConcordance,
  resolveCoverageMembers,
  temporalRef,
  validateTemporalMapping,
  type TemporalMapping,
  type TemporalParser,
  type SemanticSchema,
  type QuerySpec,
} from "../src";

const time = { id: "time", name: "Time" };
const space = { id: "space", name: "Space" };
const iso = { id: "iso3", revision: "v1" };
const french = timeFormatLocale({
  dateTime: "%x %X",
  date: "%d/%m/%Y",
  time: "%H:%M:%S",
  periods: ["AM", "PM"],
  days: [
    "dimanche",
    "lundi",
    "mardi",
    "mercredi",
    "jeudi",
    "vendredi",
    "samedi",
  ],
  shortDays: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
  months: [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
  ],
  shortMonths: [
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
  ],
});
const parser: TemporalParser = (value, mapping) => {
  if (
    mapping.locale &&
    mapping.locale !== "en-US" &&
    mapping.locale !== "fr-FR"
  )
    return null;
  const parse = mapping.locale === "fr-FR" ? french.utcParse : utcParse;
  const format = mapping.locale === "fr-FR" ? french.utcFormat : utcFormat;
  const date = parse(mapping.format)(value);
  if (
    !date ||
    format(mapping.format)(date).toLowerCase() !== value.toLowerCase()
  )
    return null;
  const month = date.getUTCMonth() + 1;
  return {
    year: date.getUTCFullYear(),
    month,
    day: date.getUTCDate(),
    quarter: Math.ceil(month / 3),
  };
};
const options = { temporalParser: parser };
const year: TemporalMapping = { granularity: "year", format: "%Y" };
const labeledYear: TemporalMapping = { granularity: "year", format: "Year %Y" };
const month: TemporalMapping = { granularity: "month", format: "%Y-%m" };
const day: TemporalMapping = { granularity: "day", format: "%Y-%m-%d" };
const concordance = resolveConcordance(
  ["USA", "CAN"].map((code) => ({
    source: codedRef(space.id, iso.id, iso.revision, code),
    canonical: canonicalMember(space.id, code),
    relationship: "exact" as const,
    verified: true,
    revision: "mapping-v1",
    provenance: "Synthetic reviewed ISO fixture",
  })),
  { revision: "mapping-v1" },
);
function schema(
  id: string,
  mapping: TemporalMapping,
  geographic = false,
): SemanticSchema {
  return {
    id: id + "-schema",
    revision: "schema-v1",
    dimensions: [
      ...(geographic
        ? [{ field: "country", dimension: space, codelist: iso }]
        : []),
      { field: "date", dimension: time, temporal: mapping },
    ],
    measures: [
      {
        field: "value",
        measure: { id, name: id, unit: "people", aggregation: "sum" },
        scale: 1000,
      },
    ],
  };
}
function cube(id: string, mapping: TemporalMapping, dates: string[]) {
  return canonicalizeCube(
    createCube(
      dates.map((date, i) => ({ date, value: String(i + 1) })),
      schema(id, mapping),
      { datasetId: id, revision: "data-v1" },
      options,
    ),
  );
}
describe("native temporal dimensions with real D3 UTC parser", () => {
  it.each([
    ["2024", year, "year:2024"],
    ["Year 2024", labeledYear, "year:2024"],
    [
      "Q1 2024",
      { granularity: "quarter", format: "Q%q %Y" },
      "quarter:2024-Q1",
    ],
    ["2024-01", month, "month:2024-01"],
    ["Jan 2024", { granularity: "month", format: "%b %Y" }, "month:2024-01"],
    [
      "January 2024",
      { granularity: "month", format: "%B %Y" },
      "month:2024-01",
    ],
    [
      "février 2024",
      { granularity: "month", format: "%B %Y", locale: "fr-FR" },
      "month:2024-02",
    ],
    ["2024-02-29", day, "day:2024-02-29"],
    [
      "29/02/2024",
      { granularity: "day", format: "%d/%m/%Y" },
      "day:2024-02-29",
    ],
    ["[2024]%", { granularity: "year", format: "[%Y]%%" }, "year:2024"],
  ] as const)("normalizes %s", (value, mapping, expected) => {
    expect(temporalRef(time.id, value, mapping, parser).period).toBe(expected);
  });

  it.each([
    ["2023-02-29", day],
    ["1900-02-29", day],
    ["2024-04-31", day],
    ["2024-13", month],
    ["2024-00", month],
    ["0000", year],
    ["Q5 2024", { granularity: "quarter", format: "Q%q %Y" }],
    ["", year],
    ["2024x", year],
    ["24", year],
    ["2024\n", year],
  ] as const)("rejects invalid input %j", (value, mapping) => {
    expect(() => temporalRef(time.id, value, mapping, parser)).toThrow();
  });

  it.each(["%y", "%Y-%m", "%Y%Y", "%Y %H", "%Y%"])(
    "rejects incompatible year format %s",
    (format) => {
      expect(() =>
        validateTemporalMapping({ granularity: "year", format }),
      ).toThrow();
    },
  );

  it("rejects absent adapters and impossible canonical dates", () => {
    expect(() => temporalRef(time.id, "2024", year)).toThrow(
      "Temporal parser required",
    );
    expect(() =>
      temporalRef(time.id, "2024-02-30", day, () => ({
        year: 2024,
        month: 2,
        day: 30,
      })),
    ).toThrow();
  });

  it("uses UTC independently of process timezone", () => {
    const previous = process.env.TZ;
    try {
      for (const zone of ["UTC", "America/New_York", "Pacific/Auckland"]) {
        process.env.TZ = zone;
        expect(temporalRef(time.id, "2024-03-10", day, parser).period).toBe(
          "day:2024-03-10",
        );
      }
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });

  it("joins equivalent physical formats without concordances and preserves source provenance", () => {
    const a = cube("a", year, ["2024"]);
    const b = cube("b", labeledYear, ["Year 2024"]);
    const joined = integrateCubes(a, b);
    expect(joined.observations).toHaveLength(1);
    expect(joined.observations[0].coordinate.members[0].id).toBe("year:2024");
    expect(
      joined.observations[0].values.b.provenance.sourceCoordinate.members[0],
    ).toMatchObject({
      kind: "temporal",
      code: "Year 2024",
      temporal: labeledYear,
    });
    expect(joined.concordanceRevisions).toEqual([]);
  });

  it("rejects cross-granularity joins and plans", () => {
    const a = cube("a", year, ["2024"]);
    const b = cube("b", day, ["2024-01-01"]);
    expect(() => integrateCubes(a, b)).toThrow();
    expect(() => integrateCubes(a, b, { join: "full" })).toThrow();
    expect(() =>
      planQuery(
        { version: 1, dimensions: ["time"], measures: ["a", "b"] },
        {
          sources: [a, b].map(describeQuerySource),
        },
      ),
    ).toThrow();
  });

  it("detects duplicates even when different source case normalizes identically", () => {
    expect(() =>
      cube("a", { granularity: "month", format: "%b %Y" }, [
        "Jan 2024",
        "JAN 2024",
      ]),
    ).toThrow();
  });

  it("filters by native period, orders chronologically and rejects mixed-grain bounds", async () => {
    const a = cube("a", year, ["2025", "2023", "2024", "2022"]);
    const provider = createInMemoryProvider([a]);
    const query: QuerySpec = {
      version: 1,
      dimensions: ["time"],
      measures: ["a"],
      temporalRanges: [
        {
          dimensionId: "time",
          start: "year:2022",
          end: "year:2025",
          includeEnd: false,
        },
      ],
      orderBy: [{ kind: "dimension", dimensionId: "time", direction: "asc" }],
    };
    const result = await executeQuery(
      planQuery(query, { sources: provider.sources }),
      { provider },
    );
    expect(result.observations.map((r) => r.coordinate.members[0].id)).toEqual([
      "year:2022",
      "year:2023",
      "year:2024",
    ]);
    expect(() =>
      planQuery(
        {
          ...query,
          temporalRanges: [{ dimensionId: "time", start: "day:2024-01-01" }],
        },
        { sources: provider.sources },
      ),
    ).toThrow();
    expect(() =>
      planQuery({ ...query, dimensions: [] }, { sources: provider.sources }),
    ).toThrow();
  });

  it("counts temporal coverage and resolves without a code list", () => {
    const source = createCodedCoverageSource(
      [{ date: "2024" }, { date: "2024" }, { date: "2025" }],
      {
        id: "coverage",
        revision: "v1",
        dimensions: [{ field: "date", dimension: time, temporal: year }],
      },
      { datasetId: "coverage", revision: "v1" },
      options,
    );
    const plan = planCoverageQuery(
      { version: 1, source: "coverage", dimensions: ["time"] },
      {
        sources: [describeCodedCoverageSource(source)],
      },
    );
    const result = executeCoverageQuery(plan, [source]);
    expect(result.members.map((m) => m.sourceCoordinateCount)).toEqual([2, 1]);
    expect(
      resolveCoverageMembers(result, "time").members.map((m) => m.id),
    ).toEqual(["year:2024", "year:2025"]);
    expect(
      resolveCoverageMembers(result, "time").concordanceRevision,
    ).toBeUndefined();
  });

  it("aggregates population in thousands across countries at one year, not across years", async () => {
    const rows = [
      { country: "USA", date: "2024", value: "340000" },
      { country: "CAN", date: "2024", value: "40000" },
      { country: "USA", date: "2025", value: "341000" },
      { country: "", date: "2024", value: "380000" },
    ];
    // Host explicitly excludes aggregate/non-country rows; never double count.
    const population = canonicalizeCube(
      createCube(
        rows.filter((r) => r.country !== ""),
        schema("population", year, true),
        { datasetId: "population", revision: "v1" },
        options,
      ),
      concordance,
    );
    const provider = createInMemoryProvider([population]);
    const result = await executeQuery(
      planQuery(
        {
          version: 1,
          dimensions: ["time"],
          measures: ["population"],
          filters: [{ dimensionId: "time", memberIds: ["year:2024"] }],
        },
        { sources: provider.sources },
      ),
      { provider },
    );
    expect(result.observations).toHaveLength(1);
    expect(result.observations[0].values.population?.value).toBe(380000000);
    expect(result.concordanceRevisions).toEqual(["mapping-v1"]);
  });
});
