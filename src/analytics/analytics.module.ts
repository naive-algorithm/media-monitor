import { Module } from "@nestjs/common";
import { DatabaseModule } from "src/database/database.module";
import { AnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";
import { AnalyticsController } from "./analytics.controller";

@Module({
  imports: [DatabaseModule],
  providers: [AnalyticsRepository, AnalyticsService],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
