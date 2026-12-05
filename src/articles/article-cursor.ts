import type { ArticleCursor } from "./articles.types";
import { isISO8601 } from "class-validator";

const pgIntMaxValue = 2_147_483_647;
// Match the UTC timestamp format emitted by the pagination query, including microseconds.
const cursorTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;

export function encodeArticleCursor(cursor: ArticleCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeArticleCursor(encoded: string): ArticleCursor {
  const json = Buffer.from(encoded, "base64url").toString("utf8");
  const value: unknown = JSON.parse(json);

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid article cursor");
  }

  if (
    !("id" in value) ||
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    value.id < 1 ||
    value.id > pgIntMaxValue ||
    !("publishedAt" in value) ||
    typeof value.publishedAt !== "string"
  ) {
    throw new Error("Invalid article cursor");
  }

  if (
    !cursorTimestampPattern.test(value.publishedAt) ||
    !isISO8601(value.publishedAt, {
      strict: true,
      strictSeparator: true,
    })
  ) {
    throw new Error("Invalid article cursor");
  }

  return {
    id: value.id,
    publishedAt: value.publishedAt,
  };
}
