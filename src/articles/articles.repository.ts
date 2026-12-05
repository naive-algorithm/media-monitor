import { Injectable, Inject } from "@nestjs/common";
import { Article } from "./article.entity";
import { Pool } from "pg";
import { DATABASE_POOL } from "src/database/database.constant";
import {
  CreateArticleResult,
  CreateArticleStatus,
} from "./create-article.types";
import type { ArticleCursor, ArticlePage } from "./articles.types";

type ArticleByTopicRow = {
  id: number;
  source_id: number;
  title: string;
  description: string | null;
  url: string;
  external_id: string;
  published_at: Date;
  cursor_published_at: string;
};

@Injectable()
export class ArticlesRepository {
  constructor(@Inject(DATABASE_POOL) private pool: Pool) {}

  private mapRowToArticle(row: any): Article {
    return new Article(
      row.id,
      row.source_id,
      row.title,
      row.description,
      row.url,
      row.external_id,
      new Date(row.published_at),
    );
  }

  async findAll(): Promise<Article[]> {
    const result = await this.pool.query("SELECT * FROM articles");
    return result.rows.map((row) => this.mapRowToArticle(row));
  }

  async findById(id: number): Promise<Article | undefined> {
    const result = await this.pool.query(
      "SELECT * FROM articles WHERE id = $1",
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      return undefined;
    }
    return this.mapRowToArticle(row);
  }

  async findByTopic(
    topicCode: string,
    classifierVersion: string,
    limit: number,
    cursor?: ArticleCursor,
  ): Promise<ArticlePage<Article>> {
    const parameters: Array<string | number> = [
      topicCode,
      classifierVersion,
      limit + 1,
    ];

    let cursorCondition = "";
    if (cursor) {
      cursorCondition = `AND (a.published_at, a.id) < ($4::timestamptz, $5::integer)`;
      parameters.push(cursor.publishedAt, cursor.id);
    }

    const result = await this.pool.query<ArticleByTopicRow>(
      `
        SELECT
          a.*,
          to_char(
            a.published_at AT TIME ZONE 'UTC',
            'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
          ) AS cursor_published_at
        FROM articles AS a
        JOIN article_classifications AS c
          ON c.article_id = a.id
        JOIN article_classification_topics AS t
          ON t.classification_id = c.id
        WHERE t.topic_code = $1
          AND c.classifier_version = $2
          ${cursorCondition}
        ORDER BY a.published_at DESC, a.id DESC
        LIMIT $3
      `,
      parameters,
    );

    const hasMore = result.rows.length > limit;

    const pageRows = result.rows.slice(0, limit);

    const lastRow = pageRows.at(-1);

    const nextCursor =
      hasMore && lastRow
        ? {
            id: lastRow.id,
            publishedAt: lastRow.cursor_published_at,
          }
        : null;

    return {
      articles: pageRows.map((row) => this.mapRowToArticle(row)),
      hasMore,
      nextCursor,
    };
  }

  async create(article: Article): Promise<CreateArticleResult> {
    const result = await this.pool.query(
      `
      INSERT INTO articles (
        source_id,
        title,
        description,
        url,
        external_id,
        published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (external_id, source_id)
      DO NOTHING
      RETURNING *;
      `,
      [
        article.sourceId,
        article.title,
        article.description,
        article.url,
        article.externalId,
        article.publishedAt,
      ],
    );

    if (result.rowCount === 0) {
      return { status: CreateArticleStatus.DUPLICATE };
    }

    return {
      status: CreateArticleStatus.CREATED,
      article: this.mapRowToArticle(result.rows[0]),
    };
  }

  async delete(id: number) {
    await this.pool.query("DELETE FROM articles WHERE id = $1", [id]);
  }

  async findArticleIdsPendingClassification(
    classifierVersion: string,
    limit: number,
  ): Promise<number[]> {
    if (!classifierVersion.trim()) {
      throw new Error("Classifier version must not be empty");
    }
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new RangeError(
        "Classification batch limit must be a positive integer",
      );
    }

    const result = await this.pool.query<{ id: number }>(
      `
        SELECT a.id
        FROM articles AS a
        WHERE NOT EXISTS (
          SELECT 1
          FROM article_classifications AS c
          WHERE c.article_id = a.id
            AND c.classifier_version = $1
        )
        ORDER BY a.id
        LIMIT $2
      `,
      [classifierVersion, limit],
    );

    return result.rows.map((row) => row.id);
  }
}
