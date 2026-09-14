import { motion } from 'framer-motion';
import Badge from '../../../components/common/Badge';
import { formatUpdatedAt } from '../utils/resumeModel';
import { getTemplateMeta } from '../utils/templateMeta';
import ResumeCanvas from './studio/ResumeCanvas';
import { useFitScale } from '../hooks/useFitScale';
import { fadeSlideUp } from '../../../lib/motion';

const A4_WIDTH = 794; // must match ResumeCanvas's A4_WIDTH

// Same thresholds AtsResults.jsx uses for its score gauges, so a resume's
// badge here always agrees with how that same score would be colored on
// the ATS Checker's own results page.
function atsScoreVariant(score) {
    if (score >= 75) return 'success';
    if (score >= 45) return 'warning';
    return 'error';
}

/**
 * A single resume's card in the MyResumesPage grid. Shows title, template
 * badge, last-updated label, an optional latest-ATS-score badge, and inline
 * actions (open/duplicate/delete).
 *
 * @param {{
 *   resume: import('../utils/resumeModel').ResumeDocument,
 *   atsScore?: number,
 *   onOpen: (id: string) => void,
 *   onDuplicate: (id: string) => void,
 *   onDelete: (id: string) => void,
 * }} props
 */
export default function ResumeCard({ index = 0, resume, atsScore, onOpen, onDuplicate, onDelete }) {
    const templateMeta = getTemplateMeta(resume.templateId);
    const [previewRef, previewScale] = useFitScale(A4_WIDTH);

    const bgClass = index % 2 === 0 ? 'bg-card' : 'bg-primary/5';

    return (
        <motion.div
            layout
            variants={fadeSlideUp}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2, ease: 'easeIn' } }}
            className={`group border border-border rounded-lg overflow-hidden hover:border-primary/40 hover:shadow-sm transition-all ${bgClass}`}>
            {/* Live preview strip — a true miniature of the resume itself,
                rendered via ResumeCanvas and scaled to exactly fill this
                card's width so it reads like a thumbnail image. */}
            <button
                type="button"
                onClick={() => onOpen(resume.id)}
                className="block w-full aspect-[794/1123] bg-bg-main relative overflow-hidden text-left"
            >
                <div ref={previewRef} className="absolute inset-0 pointer-events-none">
                    {previewScale > 0 && (
                        <ResumeCanvas resume={resume} scale={previewScale} />
                    )}
                </div>

                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 rounded-md bg-white text-slate-900 text-xs font-semibold flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                        Open
                    </span>
                </div>
            </button>

            <div className="p-3.5">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="text-sm font-semibold text-text-primary truncate">
                        {resume.title || 'Untitled Resume'}
                    </h3>
                </div>

                <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {templateMeta && (
                        <Badge variant="primary" size="sm">
                            {templateMeta.name}
                        </Badge>
                    )}
                    {typeof atsScore === 'number' && (
                        <Badge variant={atsScoreVariant(atsScore)} size="sm" title="Latest ATS score">
                            <span className="material-symbols-outlined text-[12px] mr-0.5">fact_check</span>
                            {atsScore}%
                        </Badge>
                    )}
                    <span className="text-xs text-text-secondary">{formatUpdatedAt(resume.updatedAt)}</span>
                </div>

                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-border">
                    <button
                        type="button"
                        title="Edit"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpen(resume.id);
                        }}
                        className="flex items-center justify-center py-1.5 rounded-md text-text-secondary hover:text-primary hover:bg-soft-primary transition-colors"
                    >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                        type="button"
                        title="Duplicate"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDuplicate(resume.id);
                        }}
                        className="flex items-center justify-center py-1.5 rounded-md text-text-secondary hover:text-primary hover:bg-soft-primary transition-colors"
                    >
                        <span className="material-symbols-outlined text-[18px]">content_copy</span>
                    </button>
                    <button
                        type="button"
                        title="Delete"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(resume.id);
                        }}
                        className="flex items-center justify-center py-1.5 rounded-md text-text-secondary hover:text-error hover:bg-error/10 transition-colors"
                    >
                        <span className="material-symbols-outlined text-[18px]">delete_outline</span>
                    </button>
                </div>
            </div>
        </motion.div>
    );
}