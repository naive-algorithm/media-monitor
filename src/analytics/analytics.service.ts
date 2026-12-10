import { BadRequestException, Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "./analytics.repository";
import type { TopicDailyCountsResult } from "./analytics.types";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_PERIOD_DAYS = 366;

@Injectable()
export class AnalyticsService {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async getTopicDailyCounts(
    topicCode: string,
    classifierVersion: string,
    from: string,
    to: string,
  ): Promise<TopicDailyCountsResult> {
    const fromInstant = `${from}T00:00:00Z`;
    const toInstant = `${to}T00:00:00Z`;

    const fromMs = Date.parse(fromInstant);
    const toMs = Date.parse(toInstant);

    if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) {
      throw new BadRequestException("Invalid date range");
    }

    if (fromMs >= toMs) {
      throw new BadRequestException("from must be earlier than to");
    }

    const periodDays = (toMs - fromMs) / MILLISECONDS_PER_DAY;

    if (periodDays > MAX_PERIOD_DAYS) {
      throw new BadRequestException(
        `Date range must not exceed ${MAX_PERIOD_DAYS} days`,
      );
    }

    const points = await this.analyticsRepository.countTopicArticlesByDay(
      topicCode,
      classifierVersion,
      fromInstant,
      toInstant,
    );

    return {
      topicCode,
      classifierVersion,
      from,
      to,
      timezone: "UTC",
      points,
    };
  }
}
