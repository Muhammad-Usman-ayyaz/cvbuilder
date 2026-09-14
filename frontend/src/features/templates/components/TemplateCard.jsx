import { motion } from 'framer-motion';
import ResumeCanvas from '../../resume/components/studio/ResumeCanvas';
import { useFitScale } from '../../resume/hooks/useFitScale';
import { fadeSlideUp } from '../../../lib/motion';

const A4_WIDTH = 794;

export default function TemplateCard({
    index = 0,
    template,
    previewResume,
    onPreview,
    onSelect,
    isSelected = false,
    isSubmitting = false,
}) {
    const [canvasContainerRef, scale] = useFitScale(A4_WIDTH);

    const bgClass = index % 2 === 0 ? 'bg-card' : 'bg-primary/5';

    return (
        <motion.div
            variants={fadeSlideUp}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            onClick={() => onSelect(template.id)}
            className={`group cursor-pointer rounded-2xl border flex flex-col overflow-hidden transition-all duration-300 shadow-xs hover:shadow-xl dark:hover:shadow-black/50 ${bgClass} ${
                isSelected
                    ? 'border-primary ring-2 ring-primary/30 shadow-md'
                    : 'border-border hover:border-primary/50'
            }`}
        >
            {/* Visual Canvas Container (A4 aspect ratio) */}
            <div className="relative w-full aspect-[794/1050] bg-bg-main overflow-hidden border-b border-border/60 select-none">
                <div ref={canvasContainerRef} className="absolute inset-0 pointer-events-none">
                    {scale > 0 && previewResume && (
                        <ResumeCanvas resume={previewResume} scale={scale} />
                    )}
                </div>

                {/* Optional Active Badge */}
                {isSelected && (
                    <div className="absolute top-3 right-3 z-10">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-white text-[11px] font-bold shadow-md">
                            <span className="material-symbols-outlined text-[13px]">check_circle</span>
                            Active
                        </span>
                    </div>
                )}

                {/* Hover Reveal Overlay */}
                <div className="absolute inset-0 bg-slate-950/40 dark:bg-slate-950/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center gap-2.5 p-4 z-10">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelect(template.id);
                        }}
                        disabled={isSubmitting}
                        className="w-full max-w-[160px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.98] text-white text-xs font-bold shadow-lg flex items-center justify-center gap-1.5 transition-all duration-200 transform translate-y-2 group-hover:translate-y-0 disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                        ) : (
                            <>
                                <span>Use Template</span>
                                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onPreview(template);
                        }}
                        className="w-full max-w-[160px] py-2 px-4 rounded-xl bg-white/95 dark:bg-slate-800/95 hover:bg-white text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-md flex items-center justify-center gap-1.5 transition-all duration-200 transform translate-y-2 group-hover:translate-y-0 delay-75 border border-white/20"
                    >
                        <span className="material-symbols-outlined text-[16px] text-primary">visibility</span>
                        <span>Full Preview</span>
                    </button>
                </div>
            </div>

            {/* Template Information */}
            <div className="p-3.5 px-4 flex items-center justify-between gap-3 bg-card">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[17px] text-primary shrink-0">
                            {template.icon || 'description'}
                        </span>
                        <h3 className="text-sm font-bold text-text-primary tracking-tight truncate">
                            {template.name}
                        </h3>
                    </div>
                    {template.tagline && (
                        <p className="text-[11px] font-medium text-text-secondary truncate mt-0.5 pl-6">
                            {template.tagline}
                        </p>
                    )}
                </div>

                <div className="shrink-0 text-text-secondary group-hover:text-primary transition-colors">
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </div>
            </div>
        </motion.div>
    );
}
