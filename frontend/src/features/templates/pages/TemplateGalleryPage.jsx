import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProfile } from '../../../context/ProfileContext';
import { useResumes } from '../../resume/hooks/useResumes';
import { TEMPLATES, getTemplateMeta } from '../../resume/utils/templateMeta';
import { getTemplatePreviewResume } from '../utils/templatePreviewData';
import TemplateCard from '../components/TemplateCard';
import TemplatePreviewModal from '../components/TemplatePreviewModal';
import { getImportedTemplates, deleteImportedTemplate } from '../api/templateApi';
import Loader from '../../../components/feedback/Loader';
import ErrorMessage from '../../../components/common/ErrorMessage';
import { staggerContainer, fadeSlideUp } from '../../../lib/motion';

function formatDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function ImportedTemplateCard({ index = 0, template, onDelete, isDeleting }) {
  const bgClass = index % 2 === 0 ? 'bg-card' : 'bg-primary/5';
  return (
    <motion.div
      variants={fadeSlideUp}
      className={`border border-border rounded-xl overflow-hidden shadow-xs hover:border-primary/40 transition-colors ${bgClass}`}
    >
      <div className="aspect-[3/4] bg-bg-main flex flex-col items-center justify-center gap-2 p-4 text-center">
        <span className="material-symbols-outlined text-[36px] text-text-secondary/60">description</span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary bg-soft-primary px-2.5 py-0.5 rounded-md border border-primary/20">
          Imported CV
        </span>
      </div>
      <div className="p-4 border-t border-border">
        <h4 className="text-xs font-bold text-text-primary truncate">{template.name}</h4>
        <p className="text-[11px] text-text-secondary mt-0.5">
          Detected design · {formatDate(template.createdAt)}
        </p>
        <button
          type="button"
          onClick={() => onDelete(template.id)}
          disabled={isDeleting}
          className="mt-3 text-xs font-semibold text-error hover:underline disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-[14px]">delete</span>
          <span>{isDeleting ? 'Removing…' : 'Remove'}</span>
        </button>
      </div>
    </motion.div>
  );
}

export default function TemplateGalleryPage() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { createResume } = useResumes();

  const [activeFilter, setActiveFilter] = useState('all');
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Imported templates state (preserved)
  const [importedTemplates, setImportedTemplates] = useState([]);
  const [isLoadingImported, setIsLoadingImported] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getImportedTemplates()
      .then((data) => {
        if (!cancelled) setImportedTemplates(data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load imported templates.');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingImported(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDeleteImported = async (id) => {
    setDeletingId(id);
    try {
      await deleteImportedTemplate(id);
      setImportedTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to remove this template.');
    } finally {
      setDeletingId(null);
    }
  };

  // Pre-generate realistic preview documents for each built-in template
  const previewResumes = useMemo(() => {
    const map = {};
    for (const t of TEMPLATES) {
      map[t.id] = getTemplatePreviewResume(t.id, profile);
    }
    return map;
  }, [profile]);

  const filteredTemplates = useMemo(() => {
    if (activeFilter === 'all') return TEMPLATES;
    return TEMPLATES.filter((t) => t.id === activeFilter);
  }, [activeFilter]);

  const handleSelectTemplate = async (templateId) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError('');

    try {
      const templateMeta = getTemplateMeta(templateId);
      const userDisplayName = profile?.full_name || profile?.fullName;
      const defaultTitle = userDisplayName
        ? `${userDisplayName.split(' ')[0]}'s ${templateMeta.name} Resume`
        : `${templateMeta.name} Resume`;

      const newResume = await createResume({
        title: defaultTitle,
        templateId,
      });

      if (previewTemplate) setPreviewTemplate(null);
      navigate(`/resume-studio/${newResume.id}`);
    } catch (err) {
      console.error('Failed to create resume with template', err);
      if (err.status === 401 || err.message?.toLowerCase().includes('session') || err.message?.toLowerCase().includes('authenticated')) {
        setError('Your session has expired. Redirecting to login...');
        setTimeout(() => navigate('/login'), 1500);
      } else {
        setError(err.message || 'Could not start resume with this template. Please try again.');
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 pb-12 pt-4 sm:pt-6 animate-in fade-in duration-300">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-primary tracking-tight">
            Choose Your Resume Style
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Switch templates anytime in the Studio without losing content.
          </p>
        </div>

        {/* Actions & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-bg-main p-1 rounded-xl border border-border">
            {[
              { id: 'all', label: 'All Styles' },
              { id: 'classic', label: 'Classic' },
              { id: 'modern', label: 'Modern' },
              { id: 'minimal', label: 'Minimal' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${activeFilter === tab.id
                  ? 'bg-card text-primary font-bold shadow-xs border border-border/50'
                  : 'text-text-secondary hover:text-text-primary font-medium'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1.5 transition-colors bg-primary/10 hover:bg-primary/15 px-3 py-2 rounded-xl border border-primary/20"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Add style
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} className="mb-4" />}

      {/* Built-in Templates Gallery Grid */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch"
        variants={staggerContainer}
        initial="hidden"
        animate="show"
      >
        {filteredTemplates.map((template, index) => (
          <TemplateCard
            key={template.id}
            index={index}
            template={template}
            previewResume={previewResumes[template.id]}
            onPreview={(tpl) => setPreviewTemplate(tpl)}
            onSelect={handleSelectTemplate}
            isSubmitting={isSubmitting}
          />
        ))}
      </motion.div>

      {/* Full Size Preview Modal */}
      <TemplatePreviewModal
        isOpen={Boolean(previewTemplate)}
        template={previewTemplate}
        previewResume={previewTemplate ? previewResumes[previewTemplate.id] : null}
        onClose={() => setPreviewTemplate(null)}
        onSelect={handleSelectTemplate}
        isSubmitting={isSubmitting}
      />

      {/* Imported CV Templates Section (Preserved for reference / CV upload provenance) */}
      <div className="pt-8 border-t border-border/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-text-primary">
              Imported CV Designs
            </h3>
            <p className="text-xs text-text-secondary">
              Detected from CV files you have uploaded. Kept for provenance and fingerprinting reference.
            </p>
          </div>
          {importedTemplates.length > 0 && (
            <span className="text-xs font-medium text-text-secondary">
              {importedTemplates.length} detected
            </span>
          )}
        </div>

        {isLoadingImported ? (
          <div className="py-6">
            <Loader message="Loading imported designs..." />
          </div>
        ) : importedTemplates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-secondary bg-card/40">
            No external designs detected yet. When you upload a CV, its structure will appear here.
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            {importedTemplates.map((item, index) => (
              <ImportedTemplateCard
                key={item.id}
                index={index}
                template={item}
                onDelete={handleDeleteImported}
                isDeleting={deletingId === item.id}
              />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
