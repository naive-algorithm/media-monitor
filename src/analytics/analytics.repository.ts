import { Injectable, Inject } from "@nestjs/common";
import { Pool } from "pg";
import { DATABASE_POOL } from "src/database/database.constant";
import type { TopicDailyCount } from "./analytics.types";

type TopicDailyCountRow = {
  date: string;
  article_count: string;
};

@Injectable()
export class AnalyticsRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async countTopicArticlesByDay(
    topicCode: string,
    classifierVersion: string,
    from: string,
    to: string,
  ): Promise<TopicDailyCount[]> {
    const result = await this.pool.query<TopicDailyCountRow>(
      `
        SELECT
          to_char(
            (a.published_at AT TIME ZONE 'UTC')::date,
            'YYYY-MM-DD'
          ) AS date,
          COUNT(*) AS article_count
        FROM articles AS a
        JOIN article_classifications AS c
          ON c.article_id = a.id
        JOIN article_classification_topics AS t
          ON t.classification_id = c.id
        WHERE t.topic_code = $1
          AND c.classifier_version = $2
          AND a.published_at >= $3::timestamptz
          AND a.published_at < $4::timestamptz
        GROUP BY (a.published_at AT TIME ZONE 'UTC')::date
        ORDER BY date
      `,
      [topicCode, classifierVersion, from, to],
    );

    return result.rows.map((row) => ({
      date: row.date,
      articleCount: Number(row.article_count),
    }));
  }
}
