export type ReportPage = {
  page: number;
  text: string;
};

export type FieldEvidence = {
  label: string;
  found: boolean;
  page: number;
  excerpt: string;
};

const pathologyFields: readonly [string, RegExp][] = [
  ["Diagnosis", /\b(diagnos(?:is|ed)|impression)\b/i],
  [
    "Histological subtype",
    /\b(histolog(?:y|ic(?:al)?)|subtype|carcinoma|adenocarcinoma|lymphoma|sarcoma)\b/i,
  ],
  [
    "Tumour grade",
    /\b(grade\s*[123]|grade\s+(?:one|two|three)|nottingham grade|gleason score)\b/i,
  ],
  [
    "Tumour size",
    /\b(?:tumou?r|lesion|mass)\s*(?:size|measur(?:es|ed|ing))[^.\n]{0,100}/i,
  ],
  ["Lymphovascular invasion", /\b(lymphovascular invasion|LVI)\b/i],
  ["Perineural invasion", /\b(perineural invasion|PNI)\b/i],
  ["Margin status", /\b(margins?[^.\n]{0,100})\b/i],
  [
    "Lymph node findings",
    /\b(lymph nodes?[^.\n]{0,140}|sentinel node[^.\n]{0,140})\b/i,
  ],
  [
    "TNM classification",
    /\b(TNM|pT[0-4][a-z]?|pN[0-3][a-z]?|pM[01])\b[^.\n]{0,80}/i,
  ],
  [
    "ER",
    /\b(estrogen receptor|oestrogen receptor|ER)\s*(?:status|:|=|is)?\s*(?:positive|negative|pos\.?|neg\.?|[0-9]{1,3}\s*%)?/i,
  ],
  [
    "PR",
    /\b(progesterone receptor|PR)\s*(?:status|:|=|is)?\s*(?:positive|negative|pos\.?|neg\.?|[0-9]{1,3}\s*%)?/i,
  ],
  ["HER2", /\bHER-?2\b[^.\n]{0,100}/i],
  ["Ki-67", /\bKi\s*[- ]?67\b[^.\n]{0,80}/i],
  ["PD-L1", /\bPD\s*[- ]?L1\b[^.\n]{0,80}/i],
  ["KRAS", /\bKRAS\b[^.\n]{0,80}/i],
];

export function scanFieldEvidence(
  pages: readonly ReportPage[]
): FieldEvidence[] {
  return pathologyFields.map(([label, pattern]) => {
    for (const page of pages) {
      const match = page.text.match(pattern);
      if (!match) continue;

      const matchIndex = page.text
        .toLowerCase()
        .indexOf(match[0].toLowerCase());
      const start = Math.max(0, matchIndex - 90);
      const end = Math.min(
        page.text.length,
        matchIndex + Math.max(match[0].length, 100)
      );

      return {
        label,
        found: true,
        page: page.page,
        excerpt: page.text.slice(start, end).trim(),
      };
    }

    return { label, found: false, page: 0, excerpt: "" };
  });
}
