'use client';

import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import SectionWrapper from '@/components/SectionWrapper';
import type { ProfileData } from '@/types/content';

interface AboutProps {
  profile: ProfileData | null;
}

type TextBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

const BULLET = /^(?:•\s*|-\s+)/;

/**
 * Turns plain CMS text into paragraphs and bullet lists:
 * - blank lines separate paragraphs
 * - single line breaks inside a paragraph are joined with a space
 * - lines starting with "•" or "- " are list items; consecutive bullet lines
 *   form one list even with blank lines between them
 * - a plain line directly under a bullet line (no blank line) continues that item
 */
function parseTextBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] | null = null;
  let lastLineWasBullet = false;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list?.length) blocks.push({ type: 'list', items: list });
    list = null;
  };

  for (const rawLine of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim().replace(/\s+/g, ' ');

    if (!line) {
      flushParagraph();
      lastLineWasBullet = false;
      continue;
    }

    if (BULLET.test(line)) {
      flushParagraph();
      const item = line.replace(BULLET, '').trim();
      list ??= [];
      if (item) list.push(item);
      lastLineWasBullet = Boolean(item);
      continue;
    }

    if (lastLineWasBullet && list?.length) {
      list[list.length - 1] += ` ${line}`;
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function renderTextBlocks(blocks: TextBlock[], className: string, keyPrefix: string) {
  return blocks.map((block, index) =>
    block.type === 'paragraph' ? (
      <p key={`${keyPrefix}-${index}`} className={className}>
        {block.text}
      </p>
    ) : (
      <ul key={`${keyPrefix}-${index}`} className={`${className} list-disc space-y-1 ps-5`}>
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>{item}</li>
        ))}
      </ul>
    )
  );
}

export default function About({ profile }: AboutProps) {
  const { language, t, isRTL } = useLanguage();

  const about = profile
    ? (language === 'ar' ? profile.aboutAr || profile.aboutEn : profile.aboutEn)
    : '';
  const summary = profile
    ? (language === 'ar' ? profile.summaryAr || profile.summaryEn : profile.summaryEn)
    : '';

  const summaryBlocks = parseTextBlocks(summary);
  const aboutBlocks = parseTextBlocks(about);

  const FALLBACK_EN = [
    'Turn raw data into actionable insights and decisions.',
    'Work across the full machine learning lifecycle from data collection to deployment.',
    'Build practical solutions with Python, SQL, TensorFlow, and Power BI.',
    'Focus on real-world problems where analytics meets business context.',
  ];
  const FALLBACK_AR = [
    'أحوّل البيانات الخام إلى رؤى وقرارات قابلة للتنفيذ.',
    'أعمل عبر دورة حياة تعلم الآلة من جمع البيانات حتى التقييم والنشر.',
    'أستخدم Python وSQL وTensorFlow وPower BI لبناء حلول عملية.',
    'أركز على المشكلات الواقعية التي تربط التحليل بسياق الأعمال.',
  ];

  const highlights = language === 'ar'
    ? (profile?.highlightsAr?.length ? profile.highlightsAr : FALLBACK_AR)
    : (profile?.highlightsEn?.length ? profile.highlightsEn : FALLBACK_EN);

  return (
    <SectionWrapper id="about" className="py-10 lg:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-4 lg:grid-cols-[1.45fr_0.85fr] lg:gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="space-y-3.5"
          >
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary">
              {t('About', 'نبذة')}
            </p>

            <div className="max-w-[62ch] space-y-3">
              {renderTextBlocks(summaryBlocks, 'text-[15px] leading-7 text-foreground/92', 'summary')}
              {renderTextBlocks(aboutBlocks, 'text-[13px] leading-6 text-muted-foreground', 'about')}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.06 }}
            className="glass rounded-xl p-3.5 sm:p-4"
          >
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-primary/90">
              {t('Highlights', 'أبرز النقاط')}
            </p>
            <div className="space-y-2">
              {highlights.map((highlight, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-border/60 bg-background/25 px-3 py-2.5 text-start"
                >
                  <p className="text-[13px] leading-5 text-muted-foreground">
                    {highlight}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </SectionWrapper>
  );
}
