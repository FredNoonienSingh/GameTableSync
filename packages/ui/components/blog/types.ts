export interface BlogParagraphBlock {
  type: 'paragraph';
  text: string;
}

export interface BlogListBlock {
  type: 'orderedList' | 'unorderedList';
  items: string[];
}

export interface BlogQuoteBlock {
  type: 'quote';
  text: string;
}

export type BlogContentBlock = BlogParagraphBlock | BlogListBlock | BlogQuoteBlock;

export interface BlogArticleSection {
  heading: string;
  blocks: BlogContentBlock[];
}

export interface BlogPostItem {
  id: string;
  slug: string;
  href: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  audience: string;
  audienceTone: 'b2b' | 'b2c';
  coverImage?: string | { src: string };
  publishedAt: string;
  readTimeMinutes: number;
  tags: string[];
  ctaLabel: string;
  ctaHref: string;
  sections: BlogArticleSection[];
}

export interface BlogIndexLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  filterAll: string;
  filterB2b: string;
  filterB2c: string;
  featuredBadge: string;
  readArticleCta: string;
  readTimeSuffix: string;
  emptyState: string;
  resetFilterBtn: string;
}

export interface BlogArticleLabels {
  backToBlog: string;
  readTimeSuffix: string;
  publishedLabel: string;
  ctaHeading: string;
  ctaSubtext: string;
  secondaryCtaLabel: string;
  prevArticleLabel: string;
  nextArticleLabel: string;
  allArticlesBtn: string;
}
