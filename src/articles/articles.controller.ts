import {
  Controller,
  Get,
  Delete,
  ParseIntPipe,
  Param,
  HttpCode,
  Query,
  BadRequestException,
} from "@nestjs/common";
import { ArticlesService } from "./articles.service";
import { FindArticlesByTopicDto } from "./dto/find-articles-by-topic.dto";
import { decodeArticleCursor, encodeArticleCursor } from "./article-cursor";
import type { ArticleCursor } from "./articles.types";

@Controller("articles")
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get(":id")
  findById(@Param("id", ParseIntPipe) id: number) {
    return this.articlesService.findById(id);
  }

  @Get()
  async findArticlesByTopic(@Query() query: FindArticlesByTopicDto) {
    let cursor: ArticleCursor | undefined;

    if (query.cursor !== undefined) {
      try {
        cursor = decodeArticleCursor(query.cursor);
      } catch {
        throw new BadRequestException("Invalid article cursor");
      }
    }

    const page = await this.articlesService.findByTopic(
      query.topicCode,
      query.classifierVersion,
      query.limit,
      cursor,
    );

    return {
      ...page,
      nextCursor:
        page.nextCursor === null ? null : encodeArticleCursor(page.nextCursor),
    };
  }

  @Delete(":id")
  @HttpCode(204)
  delete(@Param("id", ParseIntPipe) id: number) {
    return this.articlesService.delete(id);
  }
}
