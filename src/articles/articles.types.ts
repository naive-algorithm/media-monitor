import type { Article } from "./article.entity";

export type ArticleListItem = Pick<
  Article,
  "id" | "sourceId" | "title" | "description" | "url" | "publishedAt"
>;

export type ArticleCursor = {
  publishedAt: string;
  id: number;
};

export type ArticlePage<TArticle> = {
  articles: TArticle[];
  hasMore: boolean;
  nextCursor: ArticleCursor | null;
};
