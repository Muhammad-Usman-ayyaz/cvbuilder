/**
 * ATSReportDocument.jsx
 *
 * Professional @react-pdf/renderer Document for the ATS Analysis Report PDF.
 *
 * Core design & layout principles:
 *   1. Clean Executive Hierarchy: Document Title (21pt), Section Headings (11pt),
 *      Card Titles (9.5pt), Body (8.5pt), Metadata (7.5pt).
 *   2. Heading Anchor Pattern: Every section heading is wrapped with at least its
 *      first meaningful content item in a single `wrap={false}` container.
 *      A section heading or subgroup label will NEVER be stranded alone at the
 *      bottom of any page.
 *   3. Hyphenation Disabled: `Font.registerHyphenationCallback((word) => [word])`
 *      prevents ugly mid-word hyphenation (e.g. "produc-tion").
 *   4. Visual Decoration on <View> Only: Borders, background tints, and padding
 *      live strictly on Views to prevent flex-box measurement drift in react-pdf.
 *   5. Robust Two-Column Layouts: Width-bounded containers with flex-shrink:1 and
 *      proper line-height prevent text clipping and overlap.
 *   6. Dynamic Natural Flow: Content flows comfortably across pages with balanced
 *      density, avoiding 80% whitespace pages and cramped clusters.
 */
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import { scoreLabel } from '../utils/scoreLabel';

// Completely disable hyphenation splitting across all words in react-pdf
Font.registerHyphenationCallback((word) => [word]);

// ---------------------------------------------------------------------------
// Colour constants
// ---------------------------------------------------------------------------
const BRAND_ACCENT = '#4F46E5';
const BRAND_DARK   = '#0f172a';
const COLOR_SUCCESS = '#16a34a';
const COLOR_WARNING = '#d97706';
const COLOR_ERROR   = '#dc2626';
const COLOR_BODY    = '#1e293b';
const COLOR_MUTED   = '#475569';
const COLOR_FAINT   = '#94a3b8';
const COLOR_BG      = '#f8fafc';
const COLOR_BORDER  = '#e2e8f0';

// A4 = 595.28pt wide. Horizontal padding 36pt each side → 523pt usable.
const CONTENT_W = 523;

// Breakdown bar geometry (all in pt, no percentages)
// Label=155, gapL=8, barTrack=flex:1, gapR=8, score=28
const BD_LABEL_W = 155;
const BD_SCORE_W = 28;
const BD_GAP     = 8;
const BD_BAR_MAX = CONTENT_W - BD_LABEL_W - BD_GAP * 2 - BD_SCORE_W; // 324

function scoreColor(score) {
  if (score >= 75) return COLOR_SUCCESS;
  if (score >= 45) return COLOR_WARNING;
  return COLOR_ERROR;
}

// ---------------------------------------------------------------------------
// StyleSheet
// ---------------------------------------------------------------------------
const S = StyleSheet.create({
  // ── Page ──────────────────────────────────────────────────────────────────
  page: {
    paddingTop: 50,
    paddingBottom: 52,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: COLOR_BODY,
    lineHeight: 1.45,
    backgroundColor: '#ffffff',
  },

  // ── Fixed header (every page) ─────────────────────────────────────────────
  pageHeader: {
    position: 'absolute',
    top: 15,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLOR_BORDER,
    paddingBottom: 5,
  },
  pageHeaderBrand: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: BRAND_ACCENT,
    letterSpacing: 0.3,
  },
  pageHeaderResume: {
    fontSize: 7.5,
    color: COLOR_FAINT,
    maxWidth: 260,
  },

  // ── Fixed footer (every page) ─────────────────────────────────────────────
  pageFooter: {
    position: 'absolute',
    bottom: 15,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLOR_BORDER,
    paddingTop: 5,
  },
  pageFooterLeft: {
    fontSize: 7,
    color: COLOR_FAINT,
    flex: 1,
  },
  pageFooterRight: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: COLOR_MUTED,
    marginLeft: 8,
  },

  // ── Title block ───────────────────────────────────────────────────────────
  titleBlock: {
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: BRAND_ACCENT,
  },
  titleText: {
    fontSize: 21,
    fontFamily: 'Helvetica-Bold',
    color: BRAND_DARK,
    lineHeight: 1.2,
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  subtitleText: {
    fontSize: 8.5,
    color: COLOR_MUTED,
    lineHeight: 1.3,
  },

  // ── Sections ──────────────────────────────────────────────────────────────
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: BRAND_DARK,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingBottom: 4,
    marginBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: BRAND_ACCENT,
  },

  // ── Resume info (label + value rows) ─────────────────────────────────────
  infoRow: {
    flexDirection: 'row',
    marginBottom: 3.5,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: COLOR_MUTED,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    width: 90,
    flexShrink: 0,
  },
  infoValue: {
    fontSize: 9,
    color: COLOR_BODY,
    flex: 1,
  },

  // ── Score hero card ───────────────────────────────────────────────────────
  scoreBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLOR_BG,
    borderWidth: 1,
    borderColor: COLOR_BORDER,
    borderRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  scoreNumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginRight: 16,
    flexShrink: 0,
  },
  scoreBig: {
    fontSize: 34,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1,
  },
  scoreSep: {
    fontSize: 15,
    color: COLOR_FAINT,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1,
    marginHorizontal: 3,
    marginBottom: 2,
  },
  scoreMax: {
    fontSize: 12,
    color: COLOR_FAINT,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1,
    marginBottom: 2,
  },
  scoreTextCol: {
    flex: 1,
  },
  scoreLbl: {
    fontSize: 12.5,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 2,
  },
  scoreSub: {
    fontSize: 8.5,
    color: COLOR_MUTED,
    lineHeight: 1.35,
  },

  // ── Score breakdown ───────────────────────────────────────────────────────
  bdItem: {
    marginBottom: 6.5,
  },
  bdRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bdLabel: {
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: COLOR_BODY,
    width: BD_LABEL_W,
    flexShrink: 0,
  },
  bdTrack: {
    flex: 1,
    height: 5,
    backgroundColor: COLOR_BORDER,
    borderRadius: 3,
    marginHorizontal: BD_GAP,
    overflow: 'hidden',
  },
  bdFill: {
    height: 5,
    borderRadius: 3,
  },
  bdScore: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    width: BD_SCORE_W,
    textAlign: 'right',
    flexShrink: 0,
  },
  bdExplain: {
    fontSize: 7.5,
    color: COLOR_MUTED,
    marginTop: 2,
    marginLeft: BD_LABEL_W + BD_GAP,
    marginRight: BD_SCORE_W + BD_GAP,
    lineHeight: 1.3,
  },

  // ── Requirements ─────────────────────────────────────────────────────────
  reqGroupLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
    marginBottom: 4,
  },
  reqItem: {
    flexDirection: 'row',
    marginBottom: 4.5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
    borderWidth: 1,
  },
  reqBullet: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    flexShrink: 0,
    marginRight: 6,
    marginTop: 0.5,
  },
  reqContent: {
    flex: 1,
  },
  reqText: {
    fontSize: 8.5,
    color: COLOR_BODY,
    lineHeight: 1.35,
  },
  reqEvidence: {
    fontSize: 7.5,
    color: COLOR_MUTED,
    fontFamily: 'Helvetica-Oblique',
    marginTop: 2,
    lineHeight: 1.3,
  },
  reqPref: {
    fontSize: 7,
    color: COLOR_MUTED,
    marginTop: 1.5,
  },

  // ── Keywords ──────────────────────────────────────────────────────────────
  kwSection: {
    marginBottom: 7,
  },
  kwGroupLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  kwChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  kwChipView: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    marginRight: 4,
    marginBottom: 4,
  },
  kwChipText: {
    fontSize: 7.5,
    fontFamily: 'Helvetica',
  },

  // ── Formatting checks ─────────────────────────────────────────────────────
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLOR_BORDER,
  },
  checkIcon: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    flexShrink: 0,
    marginRight: 6,
    width: 12,
    marginTop: 0.5,
  },
  checkContent: {
    flex: 1,
  },
  checkLabel: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: COLOR_BODY,
  },
  checkNote: {
    fontSize: 7.5,
    color: COLOR_MUTED,
    marginTop: 1.5,
    lineHeight: 1.3,
  },

  // ── Priority badge ────────────────────────────────────────────────────────
  priBadgeView: {
    alignSelf: 'flex-start',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    marginBottom: 4,
  },
  priBadgeText: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  // ── Content issues ────────────────────────────────────────────────────────
  issueCard: {
    borderWidth: 1,
    borderColor: COLOR_BORDER,
    borderRadius: 4,
    padding: 8,
    marginBottom: 6,
    backgroundColor: '#ffffff',
  },
  issueTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: COLOR_BODY,
    marginBottom: 4,
  },
  issueMetaLbl: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    color: COLOR_MUTED,
    marginBottom: 1.5,
  },
  issueMetaVal: {
    fontSize: 8,
    color: COLOR_MUTED,
    marginBottom: 4,
    lineHeight: 1.3,
  },
  issueSuggest: {
    fontSize: 8,
    color: COLOR_BODY,
    lineHeight: 1.35,
  },

  // ── Recommendations ───────────────────────────────────────────────────────
  recCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLOR_BORDER,
    borderRadius: 5,
    padding: 8,
    marginBottom: 6,
    backgroundColor: '#ffffff',
  },
  recBadgeView: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 9,
    overflow: 'hidden',
  },
  recBadgeText: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: BRAND_ACCENT,
    textAlign: 'center',
  },
  recBody: {
    flex: 1,
  },
  recTitle: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: COLOR_BODY,
    marginBottom: 2.5,
  },
  recWhy: {
    fontSize: 8,
    color: COLOR_MUTED,
    marginBottom: 3.5,
    lineHeight: 1.3,
  },
  recTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 3.5,
  },
  recTagView: {
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    marginRight: 3,
    marginBottom: 2.5,
    backgroundColor: '#ede9fe',
  },
  recTagText: {
    fontSize: 7,
    color: BRAND_ACCENT,
  },
  recAction: {
    fontSize: 8,
    color: COLOR_BODY,
    lineHeight: 1.35,
  },
  recActionBold: {
    fontFamily: 'Helvetica-Bold',
    color: BRAND_ACCENT,
  },

  // ── Summary / Strategy ────────────────────────────────────────────────────
  summaryRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  summaryCardCol: {
    flex: 1,
    borderRadius: 5,
    borderWidth: 1,
    padding: 8,
  },
  summaryColLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  summaryBulletRow: {
    flexDirection: 'row',
    marginBottom: 4,
    alignItems: 'flex-start',
  },
  summaryBullet: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    flexShrink: 0,
    marginRight: 5,
    marginTop: 0.5,
  },
  summaryBulletTxt: {
    fontSize: 8,
    color: COLOR_BODY,
    flex: 1,
    lineHeight: 1.35,
  },
  summaryOppCard: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderLeftWidth: 3.5,
    borderLeftColor: BRAND_ACCENT,
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  summaryOppLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: BRAND_ACCENT,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  summaryOppText: {
    fontSize: 8,
    color: COLOR_BODY,
    lineHeight: 1.4,
  },
  reportNoteCard: {
    borderWidth: 1,
    borderColor: COLOR_BORDER,
    borderRadius: 4,
    padding: 7,
    backgroundColor: COLOR_BG,
    marginTop: 4,
  },
  reportNoteText: {
    fontSize: 7,
    color: COLOR_MUTED,
    lineHeight: 1.35,
    textAlign: 'center',
  },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function safe(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') return '';
  return String(val);
}
function safeArr(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((v) => v !== null && v !== undefined && typeof v !== 'object');
}
function priorityColor(p) {
  if (p === 'high') return COLOR_ERROR;
  if (p === 'low')  return COLOR_MUTED;
  return COLOR_WARNING;
}

const BREAKDOWN_CATEGORIES = [
  ['keywordMatch',        'Keyword Match'],
  ['skillsAlignment',     'Skills Alignment'],
  ['experienceRelevance', 'Experience Relevance'],
  ['educationAlignment',  'Education Alignment'],
  ['titleAlignment',      'Job Title Alignment'],
  ['formatting',          'Formatting / ATS Compatibility'],
  ['achievements',        'Achievements / Impact'],
  ['overallRelevance',    'Overall Job Relevance'],
];

// ---------------------------------------------------------------------------
// Sub-components with Heading Anchor pattern
// ---------------------------------------------------------------------------

function SectionTitle({ children }) {
  return <Text style={S.sectionTitle}>{children}</Text>;
}

function PriorityBadge({ priority }) {
  const p = safe(priority);
  if (!p) return null;
  const color = priorityColor(p);
  return (
    <View style={[S.priBadgeView, { backgroundColor: `${color}1a` }]}>
      <Text style={[S.priBadgeText, { color }]}>
        {p.toUpperCase()} PRIORITY
      </Text>
    </View>
  );
}

function BreakdownRow({ label, cat }) {
  if (!cat) return null;
  const score     = typeof cat.score === 'number' ? cat.score : 0;
  const color     = scoreColor(score);
  const fillWidth = Math.round((Math.min(Math.max(score, 0), 100) / 100) * BD_BAR_MAX);
  const explain   = safe(cat.explanation);
  return (
    <View style={S.bdItem} wrap={false}>
      <View style={S.bdRow}>
        <Text style={S.bdLabel}>{label}</Text>
        <View style={S.bdTrack}>
          <View style={[S.bdFill, { width: fillWidth, backgroundColor: color }]} />
        </View>
        <Text style={[S.bdScore, { color }]}>{score}</Text>
      </View>
      {explain ? <Text style={S.bdExplain}>{explain}</Text> : null}
    </View>
  );
}

/**
 * RequirementGroup with Heading-Anchor pattern:
 * - If `anchorSectionTitle` is provided, the section title + group label + first item
 *   are wrapped together in a single `wrap={false}` block.
 * - For all other groups, group label + first item are wrapped in `wrap={false}`.
 * - This guarantees that neither the section heading nor any group label can EVER
 *   be stranded alone at the bottom of a page.
 */
function RequirementGroup({
  title,
  bullet,
  bulletColor,
  bgColor,
  borderColor,
  items,
  anchorSectionTitle = null,
}) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (list.length === 0) return null;

  const first = list[0];
  const rest  = list.slice(1);

  const renderCard = (req, idx) => (
    <View
      key={idx}
      style={[S.reqItem, {
        backgroundColor: bgColor || '#ffffff',
        borderColor: borderColor || COLOR_BORDER,
      }]}
      wrap={false}
    >
      <Text style={[S.reqBullet, { color: bulletColor }]}>{bullet}</Text>
      <View style={S.reqContent}>
        <Text style={S.reqText}>{safe(req.text)}</Text>
        {req.isPreferred ? <Text style={S.reqPref}>(Preferred)</Text> : null}
        {safe(req.evidence) ? <Text style={S.reqEvidence}>{safe(req.evidence)}</Text> : null}
      </View>
    </View>
  );

  return (
    <View style={{ marginBottom: 4 }}>
      {/* Anchor: Heading (if first) + Subgroup Label + 1st item stay together */}
      <View wrap={false}>
        {anchorSectionTitle ? <SectionTitle>{anchorSectionTitle}</SectionTitle> : null}
        <Text style={[S.reqGroupLabel, { color: bulletColor }]}>
          {title} ({list.length})
        </Text>
        {renderCard(first, 0)}
      </View>
      {/* Remaining cards flow freely, each card staying intact */}
      {rest.map((req, i) => renderCard(req, i + 1))}
    </View>
  );
}

/**
 * KeywordGroup with Heading-Anchor pattern:
 * Label + Chips wrap together in `wrap={false}` so chips never detach from label.
 * If `anchorSectionTitle` is passed, section title is also anchored.
 */
function KeywordGroup({
  label,
  keywords,
  labelColor,
  chipBg,
  chipBorder,
  chipColor,
  anchorSectionTitle = null,
}) {
  const chips = safeArr(keywords);
  if (chips.length === 0) return null;
  return (
    <View style={S.kwSection} wrap={false}>
      {anchorSectionTitle ? <SectionTitle>{anchorSectionTitle}</SectionTitle> : null}
      <Text style={[S.kwGroupLabel, { color: labelColor }]}>{label}</Text>
      <View style={S.kwChipRow}>
        {chips.map((kw, i) => (
          <View key={i} style={[S.kwChipView, { backgroundColor: chipBg, borderColor: chipBorder }]}>
            <Text style={[S.kwChipText, { color: chipColor }]}>{String(kw)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function FormattingCheck({ check }) {
  const passed = Boolean(check.passed);
  return (
    <View style={S.checkRow} wrap={false}>
      <Text style={[S.checkIcon, { color: passed ? COLOR_SUCCESS : COLOR_ERROR }]}>
        {passed ? '\u2713' : '\u2717'}
      </Text>
      <View style={S.checkContent}>
        <Text style={S.checkLabel}>{safe(check.label)}</Text>
        {safe(check.note) ? <Text style={S.checkNote}>{safe(check.note)}</Text> : null}
      </View>
    </View>
  );
}

function ContentIssueCard({ issue }) {
  return (
    <View style={S.issueCard} wrap={false}>
      <PriorityBadge priority={issue.priority} />
      <Text style={S.issueTitle}>{safe(issue.issue)}</Text>
      {safe(issue.evidence) ? (
        <>
          <Text style={S.issueMetaLbl}>Evidence</Text>
          <Text style={[S.issueMetaVal, { fontFamily: 'Helvetica-Oblique' }]}>
            "{safe(issue.evidence)}"
          </Text>
        </>
      ) : null}
      {safe(issue.whyItMatters) ? (
        <>
          <Text style={S.issueMetaLbl}>Why it matters</Text>
          <Text style={S.issueMetaVal}>{safe(issue.whyItMatters)}</Text>
        </>
      ) : null}
      {safe(issue.suggestion) ? (
        <>
          <Text style={[S.issueMetaLbl, { color: BRAND_ACCENT }]}>Suggestion</Text>
          <Text style={S.issueSuggest}>{safe(issue.suggestion)}</Text>
        </>
      ) : null}
    </View>
  );
}

function RecommendationCard({ rec, rank }) {
  const jdReqs = safeArr(rec.jdRequirements);
  const action = safe(rec.action);
  return (
    <View style={S.recCard} wrap={false}>
      <View style={S.recBadgeView}>
        <Text style={S.recBadgeText}>{rank}</Text>
      </View>
      <View style={S.recBody}>
        <PriorityBadge priority={rec.priority} />
        <Text style={S.recTitle}>{safe(rec.issue)}</Text>
        {safe(rec.why) ? <Text style={S.recWhy}>{safe(rec.why)}</Text> : null}
        {jdReqs.length > 0 && (
          <View style={S.recTagRow}>
            {jdReqs.map((r, i) => (
              <View key={i} style={S.recTagView}>
                <Text style={S.recTagText}>{String(r)}</Text>
              </View>
            ))}
          </View>
        )}
        {action ? (
          <Text style={S.recAction}>
            <Text style={S.recActionBold}>Action: </Text>
            {action}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main Document
// ---------------------------------------------------------------------------

export function ATSReportDocument({ result, resumeName, analysisDate }) {
  if (!result) return null;

  const {
    overallScore  = 0,
    keywordMatch,
    formatting,
    scoreBreakdown,
    requirements,
    keywords,
    contentIssues,
    recommendations,
    summary,
  } = result;

  const safeScore      = typeof overallScore === 'number' ? overallScore : 0;
  const color_         = scoreColor(safeScore);
  const labelText      = scoreLabel(safeScore);
  const safeResumeName = safe(resumeName) || 'Unnamed Resume';
  const safeDate       = safe(analysisDate) || new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const checks = Array.isArray(formatting?.checks) ? formatting.checks : [];
  const isLegacy = !scoreBreakdown && !requirements && !keywords && !contentIssues && !recommendations && !summary;

  const sublabel =
    safeScore >= 90 ? 'Excellent alignment with target job requirements.' :
    safeScore >= 80 ? 'Good alignment with the job requirements, with several areas that could still be improved.' :
    safeScore >= 70 ? 'Moderate match. Several important requirements could be better addressed.' :
    safeScore >= 60 ? 'Weak alignment. This resume would likely not pass ATS screening for this role.' :
                      'Poor match. Significant gaps exist between the resume and the job requirements.';

  // Determine first available requirement group for heading anchor
  const hasMatched   = Array.isArray(requirements?.matched) && requirements.matched.length > 0;
  const hasPartial   = Array.isArray(requirements?.partial) && requirements.partial.length > 0;
  const hasMissing   = Array.isArray(requirements?.missing) && requirements.missing.length > 0;
  const hasPreferred = Array.isArray(requirements?.preferred) && requirements.preferred.length > 0;

  const firstReqGroup = hasMatched ? 'matched' : (hasPartial ? 'partial' : (hasMissing ? 'missing' : (hasPreferred ? 'preferred' : null)));

  // Formatting checks anchor: first 2 checks anchor with SectionTitle
  const firstChecks = checks.slice(0, 2);
  const restChecks  = checks.slice(2);

  // Content issues anchor: first issue anchors with SectionTitle
  const issuesList = Array.isArray(contentIssues) ? contentIssues.filter(Boolean) : [];
  const firstIssue = issuesList[0];
  const restIssues = issuesList.slice(1);

  // Recommendations anchor: first recommendation anchors with SectionTitle
  const recsList = Array.isArray(recommendations) ? recommendations.filter(Boolean) : [];
  const firstRec = recsList[0];
  const restRecs = recsList.slice(1);

  return (
    <Document
      title={`ATS Report — ${safeResumeName}`}
      author="AI Resume Builder"
      creator="CVBuilder"
      subject="ATS Analysis Report"
    >
      <Page size="A4" style={S.page}>

        {/* ── Fixed header ─────────────────────────────────────── */}
        <View style={S.pageHeader} fixed>
          <Text style={S.pageHeaderBrand}>AI RESUME BUILDER · ATS ANALYSIS REPORT</Text>
          <Text style={S.pageHeaderResume}>{safeResumeName}</Text>
        </View>

        {/* ── Fixed footer ─────────────────────────────────────── */}
        <View style={S.pageFooter} fixed>
          <Text style={S.pageFooterLeft}>Confidential — {safeResumeName}</Text>
          <Text
            style={S.pageFooterRight}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>

        {/* ═══════════════════════════════════════════════════════
            PAGE 1: EXECUTIVE SUMMARY
        ═══════════════════════════════════════════════════════ */}
        <View style={S.titleBlock}>
          <Text style={S.titleText}>ATS Analysis Report</Text>
          <Text style={S.subtitleText}>Applicant Tracking System Compatibility &amp; Comprehensive Job Match Audit</Text>
        </View>

        <View style={S.section}>
          <SectionTitle>Resume Information</SectionTitle>
          <View style={S.infoRow}>
            <Text style={S.infoLabel}>Resume</Text>
            <Text style={S.infoValue}>{safeResumeName}</Text>
          </View>
          <View style={S.infoRow}>
            <Text style={S.infoLabel}>Audit Date</Text>
            <Text style={S.infoValue}>{safeDate}</Text>
          </View>
          {isLegacy && (
            <Text style={{ fontSize: 8, color: COLOR_MUTED, marginTop: 3 }}>
              Note: Detailed category breakdown unavailable for this older check — summary data only.
            </Text>
          )}
        </View>

        <View style={S.section}>
          <SectionTitle>Overall ATS Score</SectionTitle>
          <View style={S.scoreBlock}>
            <View style={S.scoreNumRow}>
              <Text style={[S.scoreBig, { color: color_ }]}>{safeScore}</Text>
              <Text style={S.scoreSep}>/</Text>
              <Text style={S.scoreMax}>100</Text>
            </View>
            <View style={S.scoreTextCol}>
              <Text style={[S.scoreLbl, { color: color_ }]}>{labelText}</Text>
              <Text style={S.scoreSub}>{sublabel}</Text>
            </View>
          </View>
        </View>

        {scoreBreakdown && (
          <View style={S.section}>
            <SectionTitle>Score Breakdown</SectionTitle>
            {BREAKDOWN_CATEGORIES.map(([key, label]) => {
              const cat = scoreBreakdown[key];
              return cat ? <BreakdownRow key={key} label={label} cat={cat} /> : null;
            })}
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════
            PAGE 2: JOB REQUIREMENTS & KEYWORDS
            break ensures Page 1 serves as clean Executive Summary
        ═══════════════════════════════════════════════════════ */}
        {requirements && (
          <View style={S.section} break>
            <RequirementGroup
              title="Matched Requirements"
              bullet="+"
              bulletColor={COLOR_SUCCESS}
              bgColor="#f0fdf4"
              borderColor="#bbf7d0"
              items={requirements.matched}
              anchorSectionTitle={firstReqGroup === 'matched' ? 'Job Requirements Analysis' : null}
            />
            <RequirementGroup
              title="Partially Matched"
              bullet="~"
              bulletColor={COLOR_WARNING}
              bgColor="#fffbeb"
              borderColor="#fde68a"
              items={requirements.partial}
              anchorSectionTitle={firstReqGroup === 'partial' ? 'Job Requirements Analysis' : null}
            />
            <RequirementGroup
              title="Missing Requirements"
              bullet="-"
              bulletColor={COLOR_ERROR}
              bgColor="#fef2f2"
              borderColor="#fecaca"
              items={requirements.missing}
              anchorSectionTitle={firstReqGroup === 'missing' ? 'Job Requirements Analysis' : null}
            />
            <RequirementGroup
              title="Preferred (Optional)"
              bullet="*"
              bulletColor={COLOR_FAINT}
              bgColor={COLOR_BG}
              borderColor={COLOR_BORDER}
              items={requirements.preferred}
              anchorSectionTitle={firstReqGroup === 'preferred' ? 'Job Requirements Analysis' : null}
            />
          </View>
        )}

        {/* ── Keyword Analysis (anchored title) ────────────────── */}
        <View style={S.section}>
          {keywords ? (
            <>
              <KeywordGroup
                label={`High Priority — Missing (${safeArr(keywords.missingHighPriority).length})`}
                keywords={keywords.missingHighPriority}
                labelColor={COLOR_ERROR}
                chipBg="#fef2f2" chipBorder="#fca5a5" chipColor={COLOR_ERROR}
                anchorSectionTitle="Keyword Analysis"
              />
              <KeywordGroup
                label={`Medium Priority — Missing (${safeArr(keywords.missingMediumPriority).length})`}
                keywords={keywords.missingMediumPriority}
                labelColor={COLOR_WARNING}
                chipBg="#fffbeb" chipBorder="#fde68a" chipColor={COLOR_WARNING}
              />
              <KeywordGroup
                label={`Matched Keywords (${safeArr(keywords.matched).length})`}
                keywords={keywords.matched}
                labelColor={COLOR_SUCCESS}
                chipBg="#f0fdf4" chipBorder="#86efac" chipColor={COLOR_SUCCESS}
              />
              <KeywordGroup
                label={`Partial — Listed but not elaborated on (${safeArr(keywords.partial).length})`}
                keywords={keywords.partial}
                labelColor={COLOR_MUTED}
                chipBg={COLOR_BG} chipBorder={COLOR_BORDER} chipColor={COLOR_MUTED}
              />
            </>
          ) : keywordMatch ? (
            <>
              <KeywordGroup
                label={`Matched (${safeArr(keywordMatch.matched).length})`}
                keywords={keywordMatch.matched}
                labelColor={COLOR_SUCCESS}
                chipBg="#f0fdf4" chipBorder="#86efac" chipColor={COLOR_SUCCESS}
                anchorSectionTitle="Keyword Analysis"
              />
              <KeywordGroup
                label={`Missing (${safeArr(keywordMatch.missing).length})`}
                keywords={keywordMatch.missing}
                labelColor={COLOR_ERROR}
                chipBg="#fef2f2" chipBorder="#fca5a5" chipColor={COLOR_ERROR}
              />
            </>
          ) : (
            <View wrap={false}>
              <SectionTitle>Keyword Analysis</SectionTitle>
              <Text style={{ fontSize: 8.5, color: COLOR_MUTED }}>No keyword data available.</Text>
            </View>
          )}
        </View>

        {/* ═══════════════════════════════════════════════════════
            PAGE 3+: AUDIT, IMPROVEMENTS & STRATEGY
            Natural flow with Heading Anchors guarantees headings
            never strand and sections balance naturally.
        ═══════════════════════════════════════════════════════ */}
        {checks.length > 0 && (
          <View style={S.section} break>
            {/* Heading anchor: SectionTitle + first 2 checks stay together */}
            <View wrap={false}>
              <SectionTitle>Formatting &amp; ATS-Friendliness</SectionTitle>
              {firstChecks.map((check, i) => <FormattingCheck key={i} check={check} />)}
            </View>
            {restChecks.map((check, i) => <FormattingCheck key={i + 2} check={check} />)}
          </View>
        )}

        {issuesList.length > 0 && (
          <View style={S.section}>
            {/* Heading anchor: SectionTitle + 1st issue card stay together */}
            <View wrap={false}>
              <SectionTitle>Content Quality Issues</SectionTitle>
              <ContentIssueCard issue={firstIssue} />
            </View>
            {restIssues.map((issue, i) => <ContentIssueCard key={i + 1} issue={issue} />)}
          </View>
        )}

        {recsList.length > 0 && (
          <View style={S.section}>
            {/* Heading anchor: SectionTitle + 1st improvement card stay together */}
            <View wrap={false}>
              <SectionTitle>Top Improvements</SectionTitle>
              <RecommendationCard rec={firstRec} rank={1} />
            </View>
            {restRecs.map((rec, i) => <RecommendationCard key={i + 2} rec={rec} rank={i + 2} />)}
          </View>
        )}

        {summary && (
          <View style={S.section}>
            {/* Heading anchor: SectionTitle + Strengths & Weaknesses columns stay together */}
            <View wrap={false}>
              <SectionTitle>Why Your Score Is {safeScore}</SectionTitle>
              <View style={S.summaryRow}>
                {Array.isArray(summary.strengths) && summary.strengths.length > 0 && (
                  <View style={[S.summaryCardCol, { marginRight: 10, backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                    <Text style={[S.summaryColLabel, { color: COLOR_SUCCESS }]}>Key Strengths</Text>
                    {summary.strengths.filter(Boolean).map((s, i) => (
                      <View key={i} style={S.summaryBulletRow}>
                        <Text style={[S.summaryBullet, { color: COLOR_SUCCESS }]}>{'\u2713'}</Text>
                        <Text style={S.summaryBulletTxt}>{safe(s)}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {Array.isArray(summary.weaknesses) && summary.weaknesses.length > 0 && (
                  <View style={[S.summaryCardCol, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
                    <Text style={[S.summaryColLabel, { color: COLOR_ERROR }]}>Areas for Improvement</Text>
                    {summary.weaknesses.filter(Boolean).map((s, i) => (
                      <View key={i} style={S.summaryBulletRow}>
                        <Text style={[S.summaryBullet, { color: COLOR_ERROR }]}>{'\u2717'}</Text>
                        <Text style={S.summaryBulletTxt}>{safe(s)}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {safe(summary.biggestOpportunity) && (
              <View style={S.summaryOppCard} wrap={false}>
                <Text style={S.summaryOppLabel}>Strategic Focus &amp; Biggest Opportunity</Text>
                <Text style={S.summaryOppText}>{safe(summary.biggestOpportunity)}</Text>
              </View>
            )}

            <View style={S.reportNoteCard} wrap={false}>
              <Text style={S.reportNoteText}>
                This ATS analysis is generated using AI-powered semantic matching against target job specifications. Applying the prioritized recommendations above directly enhances ATS keyword alignment and screening pass rates.
              </Text>
            </View>
          </View>
        )}

      </Page>
    </Document>
  );
}

export default ATSReportDocument;
