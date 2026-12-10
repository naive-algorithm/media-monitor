import { Controller, Get, Query } from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { GetTopicDailyCountsDto } from "./dto/get-topic-daily-counts.dto";

@Controller("analytics")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get("topics/daily")
  getTopicDailyCounts(@Query() query: GetTopicDailyCountsDto) {
    return this.analyticsService.getTopicDailyCounts(
      query.topicCode,
      query.classifierVersion,
      query.from,
      query.to,
    );
  }
}
