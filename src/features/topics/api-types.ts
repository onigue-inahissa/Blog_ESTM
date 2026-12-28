export type ApiCategory = {
  id: number;
  code: string;
  name: string;
  color_hex: string;
  sort_order: number;
};

export type ApiPublicAuthor = {
  id: number;
  username: string;
  display_name: string;
};

export type ApiTopic = {
  // Real public contract: id is topic_id. No public slug field is provided.
  id: number;
  title: string;
  body: string;
  category: ApiCategory;
  author: ApiPublicAuthor;
  created_at: string;
  updated_at: string;
};

export type ApiTopicList = {
  items: ApiTopic[];
  offset: number;
  limit: number;
};

export type ApiComment = {
  id: number;
  topic_id: number;
  parent_id: number | null;
  body: string;
  author: ApiPublicAuthor;
  created_at: string;
};

export type ApiLegacyCommentList = {
  value: ApiComment[];
  Count?: number;
};

export type ApiCommentList = ApiComment[] | ApiLegacyCommentList | ApiComment;
