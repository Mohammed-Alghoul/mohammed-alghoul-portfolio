export const projectFields = [
  ['category', 'نوع المشروع'],
  ['summary', 'ملخص المشروع'],
  ['detailTitle', 'عنوان دراسة الحالة'],
  ['detailIntro', 'مقدمة دراسة الحالة'],
  ['problemTitle', 'عنوان التحدي'],
  ['problem', 'التحدي'],
  ['approachTitle', 'عنوان الحل'],
  ['approach', 'الحل'],
  ['outcomeTitle', 'عنوان النتيجة'],
  ['outcome', 'النتيجة'],
  ['note', 'ملاحظة'],
] as const;

type ProjectField = (typeof projectFields)[number][0];
type Localized = Record<'en' | 'ar', string>;

export type VisualTagline = { title: Localized; caption: Localized };

export type PortfolioProject = Record<ProjectField, Localized> & {
  slug: string;
  number: string;
  name: string;
  status: 'live' | 'building';
  image: string;
  featured: boolean;
  stack: string[];
  /** Shown over the case-study artwork; the same words the illustration used to carry baked in. */
  visualTagline?: VisualTagline;
};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imagePattern = /^\/(?:visuals\/[a-zA-Z0-9_-]+\.(?:svg|webp|png|jpe?g|avif)|og-cover\.svg)$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasLocalizedText(value: unknown): value is Localized {
  return isRecord(value) && hasText(value.en) && hasText(value.ar);
}

export function parseProjects(value: unknown): PortfolioProject[] {
  if (!Array.isArray(value)) throw new Error('Expected a project list');

  const slugs = new Set<string>();
  const numbers = new Set<string>();
  for (const project of value) {
    if (!isRecord(project)) throw new Error('Expected a project entry');

    const { slug, number, name, status, featured, stack, image, visualTagline } = project;
    if (
      typeof slug !== 'string' || !slugPattern.test(slug) || slug.length > 64 || slugs.has(slug) ||
      typeof number !== 'string' || !/^\d{2,}$/.test(number) || numbers.has(number) ||
      !hasText(name) ||
      (status !== 'live' && status !== 'building') ||
      typeof featured !== 'boolean' ||
      typeof image !== 'string' || !imagePattern.test(image) ||
      !Array.isArray(stack) || stack.length === 0 || !stack.every(hasText)
    ) {
      throw new Error('Invalid project metadata');
    }

    for (const [key] of projectFields) {
      if (!hasLocalizedText(project[key])) {
        throw new Error(`Missing bilingual project field: ${key}`);
      }
    }

    if (visualTagline !== undefined && (
      !isRecord(visualTagline) ||
      !hasLocalizedText(visualTagline.title) ||
      !hasLocalizedText(visualTagline.caption)
    )) {
      throw new Error('Invalid bilingual artwork caption');
    }

    slugs.add(slug);
    numbers.add(number);
  }

  return value as PortfolioProject[];
}
