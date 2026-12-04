export type LessonDefinition = {
  term: string;
  text: string;
};

export type PortalLesson = {
  number: number;
  title: string;
  status: "draft" | "published";
  content: string | null;
  definitions?: LessonDefinition[];
  example?: string | null;
  video_title?: string | null;
  video_url?: string | null;
};
