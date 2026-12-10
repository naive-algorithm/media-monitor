export type TopicDailyCount = {
  date: string;
  articleCount: number;
};

export type TopicDailyCountsResult = {
  topicCode: string;
  classifierVersion: string;
  from: string;
  to: string;
  timezone: "UTC";
  points: TopicDailyCount[];
};
