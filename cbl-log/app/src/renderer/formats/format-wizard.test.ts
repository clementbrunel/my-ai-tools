import { detectFormat, compileFormat, parseLine, parseLogFormat } from "@cbl-log/shared";
import { describe, expect, it } from "vitest";
import { buildFormat, coverage, formatId, guessLevel, levelLabels, levelParts, lineRegex, tokenize, tokenShape } from "./format-wizard";

const sample = [
  "12:04:31.118 [main] <ERR> Payment gateway timeout after 30000 ms",
  "12:04:31.120 [main] <INF> Retrying (1/3)",
  "\tat com.example.Gateway.call(Gateway.java:42)",
  "12:04:32.004 [worker-2] <WRN> Slow query: 1840 ms",
  "12:04:33.551 [pool-1 thread-3] <DBG> Order 48213 confirmed",
];

describe("format assistant", () => {
  it("keeps bracketed groups as one token", () => {
    expect(tokenize("12:04 [pool-1 thread-3] <DBG> x").map((t) => t.text)).toEqual(["12:04", "[pool-1 thread-3]", "<DBG>", "x"]);
  });

  it("generalizes tokens by shape", () => {
    expect(tokenShape("12:04:31.118")).toBe("\\d+:\\d+:\\d+\\.\\d+");
    expect(tokenShape("[main]")).toBe("\\[[^\\]]*\\]");
    expect(tokenShape("main")).toBe("\\S+");
  });

  it("finds the level word in its token", () => {
    expect(levelParts("<ERR>")).toEqual({ before: "<", word: "ERR", after: ">" });
    expect(levelParts("level=WARN")).toEqual({ before: "level=", word: "WARN", after: "" });
    expect(levelParts("1234")).toBeUndefined();
  });

  it("builds a format that reads the level of every record of the sample and is detected", () => {
    const line = lineRegex(tokenize(sample[0]!), 2)!;
    const labels = levelLabels(line, sample);
    expect(labels).toEqual(["ERR", "INF", "WRN", "DBG"]);
    const levels = Object.fromEntries(labels.map((l) => [l, guessLevel(l)!]));
    const format = buildFormat("mon-app", "Mon app", line, levels);
    expect(parseLogFormat(JSON.stringify(format)).ok).toBe(true);
    expect(coverage(format, sample)).toEqual({ matched: 4, total: 5 });
    const compiled = compileFormat(format);
    expect(parseLine(compiled, sample[3]!)?.level).toBe("warn");
    expect(detectFormat(sample, [compiled])?.format.id).toBe("mon-app");
    // does not claim lines of another layout
    expect(detectFormat(["2026-10-18 10:02:11.204 ERROR [main] c.e.App - boom"], [compiled])).toBeUndefined();
  });

  it("guesses common level labels", () => {
    expect(guessLevel("SEVERE")).toBe("error");
    expect(guessLevel("wrn")).toBe("warn");
    expect(guessLevel("BANANA")).toBeUndefined();
  });

  it("makes a unique id from the name", () => {
    expect(formatId("Mon Appli été", [])).toBe("mon-appli-ete");
    expect(formatId("Mon appli", ["mon-appli"])).toBe("mon-appli-2");
    expect(formatId("!!!", [])).toBe("format");
  });
});
