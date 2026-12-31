import React, { useState, useId } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { ContractModal } from '../components/modals/ContractModal';
import { useJobs, JOB_CATEGORIES } from '../context/JobsContext';
import { useAuth } from '../context/AuthContext';
import { validateResumeForm } from '../utils/validation';
import {
  Bookmark,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  MapPin,
  LayoutList,
  LayoutGrid,
  Check,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  PlusCircle,
  Users,
  XCircle,
} from 'lucide-react';
import clsx from 'clsx';

export function Jobs() {
  const {
    jobs,
    totalContracts,
    strongMatchesCount,
    isLoading,
    activeCategory,
    setActiveCategory,
    contractTypeFilter,
    setContractTypeFilter,
    maxDistanceKm,
    setMaxDistanceKm,
    viewMode,
    setViewMode,
    sortBy,
    setSortBy,
    userProfile,
    isUpdatingResume,
    lastAiSource,
    triggerResumeUpdate,
    applications,
    isLoadingApplications,
    loadApplications,
    postJob,
    reviewApplication,
    savedJobs,
    toggleSaveJob,
    isJobSaved,
  } = useJobs();
  const { user } = useAuth();
  const isOperator = user?.role === 'operator';

  // Older or persisted profiles may not include topTravelSkills.
  const topTravelSkills = Array.isArray(userProfile?.topTravelSkills)
    ? userProfile.topTravelSkills
    : (Array.isArray(userProfile?.skills) ? userProfile.skills.slice(0, 4) : [])
        .map((skill) => typeof skill === 'string' ? { name: skill, active: true } : skill)
        .filter((skill) => skill && skill.name);

  // Modals state
  const [selectedContractForModal, setSelectedContractForModal] = useState(null);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);
  const [resumeFileName, setResumeFileName] = useState('Alex_Morgan_Resume_v2.pdf');
  const [resumeText, setResumeText] = useState(
    'EPA 608 Universal, Hydronic systems, Orbital welding (ASME Section IX), Two-phase immersion cooling, Secondary loop balancing, BMS controls'
  );
  const [resumeErrors, setResumeErrors] = useState({});
  const resumeTextId = useId();
  const resumeErrId = useId();
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isPostJobOpen, setIsPostJobOpen] = useState(false);
  const [isReviewAppsOpen, setIsReviewAppsOpen] = useState(false);
  const [isPostingJob, setIsPostingJob] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '',
    company: user?.company || 'NovaCompute Data Centers',
    city: 'Ashburn, VA',
    category: 'HVAC',
    contractType: 'Contract',
    rateMin: '65',
    rateMax: '85',
    requiredSkills: 'EPA 608 Universal, Hydronic systems',
    description: '',
    urgent: false,
  });
  const [jobFormError, setJobFormError] = useState('');
  const [isSkillsModalOpen, setIsSkillsModalOpen] = useState(false);

  const handleResumeSubmit = async (e) => {
    e.preventDefault();
    const errs = validateResumeForm({ fileName: resumeFileName, resumeText });
    if (Object.keys(errs).length > 0) {
      setResumeErrors(errs);
      return;
    }
    setResumeErrors({});
    await triggerResumeUpdate({ fileName: resumeFileName.trim(), resumeText: resumeText.trim() });
    setIsResumeModalOpen(false);
  };

  // Pagination / expansion (4 initial, "More contracts")
  const [visibleCount, setVisibleCount] = useState(4);
  const visibleJobs = jobs.slice(0, visibleCount);
  const hasMore = visibleCount < jobs.length;

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-150">
      {/* Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-2">
        <div className="group space-y-2 max-w-2xl cursor-default" tabIndex={0}>
          <span className="micro-label">SPECIALIZED TECHNICAL DISPATCH · WORKFORCE DEVELOPMENT</span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal text-tprimary tracking-[-0.01em] leading-[1.12]">
            More life. Less footprint.
          </h1>
          <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] group-focus-within:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out delay-1000 group-hover:delay-0 group-focus-within:delay-0">
            <p className="overflow-hidden text-xs sm:text-sm text-tsecondary leading-relaxed opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 ease-out delay-1000 group-hover:delay-0 group-focus-within:delay-0">
              The certified technicians behind circular infrastructure. Commissioning direct-to-chip manifolds, EPA 608 hydronics, and BMS control networks across Northern Virginia.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
          {isOperator ? (
            <>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  loadApplications();
                  setIsReviewAppsOpen(true);
                }}
                icon={Users}
                className="w-full sm:w-auto justify-center"
              >
                Review applications
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => setIsPostJobOpen(true)}
                icon={PlusCircle}
                className="w-full sm:w-auto justify-center"
              >
                Post job contract
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              size="md"
              onClick={() => setIsSavedDrawerOpen(true)}
              icon={Bookmark}
              className="w-full sm:w-auto justify-center"
            >
              Saved jobs · {savedJobs.length}
            </Button>
          )}
        </div>
      </div>

      {/* Category Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {JOB_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat;
          const count = cat === 'All contracts'
            ? totalContracts
            : jobs.filter((j) => j.category === cat).length;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={clsx(
                'flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-150 select-none shrink-0 border',
                isSelected
                  ? 'bg-thermal text-white border-thermal shadow-sm font-semibold'
                  : 'bg-card text-tsecondary border-border-subtle hover:border-border-strong hover:text-tprimary'
              )}
            >
              <span>{cat}</span>
              <span
                className={clsx(
                  'font-mono text-[10px] px-1.5 py-0.2 rounded-full',
                  isSelected ? 'bg-white/20 text-white' : 'bg-card-raised text-tmuted'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters and View Controls Bar */}
      <div className="p-4 rounded-card bg-card border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Distance & Contract type & Match summary */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={maxDistanceKm}
            onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
            className="bg-card-raised border border-border-subtle rounded-element px-3 py-1.5 text-xs text-tprimary font-medium focus:outline-none focus:border-thermal"
          >
            <option value={15}>Within 15 km</option>
            <option value={25}>Within 25 km</option>
            <option value={50}>Within 50 km</option>
          </select>

          <select
            value={contractTypeFilter}
            onChange={(e) => setContractTypeFilter(e.target.value)}
            className="bg-card-raised border border-border-subtle rounded-element px-3 py-1.5 text-xs text-tprimary font-medium focus:outline-none focus:border-thermal"
          >
            <option value="All types">Contract & Full-time</option>
            <option value="Contract">Contract only</option>
            <option value="Full-time">Full-time only</option>
          </select>

          <div className="h-4 w-px bg-border-subtle hidden sm:block" />

          <span className="text-xs text-tmuted font-mono">
            {totalContracts} contracts · <span className="text-emerald-500 font-semibold">{strongMatchesCount} strongly match</span> your experience
          </span>
        </div>

        {/* Right: Sort & List/Grid View Toggle (Required by brief) */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-card-raised border border-border-subtle rounded-element px-3 py-1.5 text-xs text-tprimary font-medium focus:outline-none focus:border-thermal"
          >
            <option value="match">Best skill match</option>
            <option value="rate">Highest rate ($/hr)</option>
            <option value="newest">Newest posted</option>
          </select>

          {/* List / Grid Toggle */}
          <div className="flex items-center bg-card-raised border border-border-subtle rounded-element p-0.5 select-none">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={clsx(
                'p-1.5 rounded-lg transition-colors',
                viewMode === 'list'
                  ? 'bg-card text-thermal shadow-sm'
                  : 'text-tmuted hover:text-tsecondary'
              )}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={clsx(
                'p-1.5 rounded-lg transition-colors',
                viewMode === 'grid'
                  ? 'bg-card text-thermal shadow-sm'
                  : 'text-tmuted hover:text-tsecondary'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout: Left Contracts (8 cols) | Right Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Job Cards */}
        <div className="lg:col-span-8 space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : (
          <div
            className={clsx(
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-4 space-y-0'
                : 'space-y-4'
            )}
          >
            {visibleJobs.map((contract) => {
              const isSaved = isJobSaved(contract.id);

              return (
                <Card
                  key={contract.id}
                  className="flex flex-col justify-between hover:border-border-strong transition-all duration-200 p-5 group"
                >
                  <div className="space-y-3">
                    {/* Top Row: Meta, Urgent pill, Bookmark, Match % */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-tmuted">
                            {contract.id}
                          </span>
                          {contract.urgent && (
                            <Badge variant="urgent" size="xs" dot={true}>
                              Urgent
                            </Badge>
                          )}
                          <span className="text-[10px] font-mono text-tmuted">
                            · {contract.postedAgo}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-tprimary tracking-tight leading-snug group-hover:text-thermal transition-colors">
                          {contract.title}
                        </h3>

                        <div className="flex items-center gap-2 text-xs text-tsecondary">
                          <span className="font-medium">{contract.company}</span>
                          <span>·</span>
                          <span className="flex items-center gap-1 text-tmuted">
                            <MapPin className="w-3 h-3" />
                            {contract.city} ({contract.distanceKm} km)
                          </span>
                        </div>
                      </div>

                      {/* Top Right: Match % & Bookmark */}
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSaveJob(contract.id)}
                          aria-label="Save job"
                          className={clsx(
                            'p-1.5 rounded-lg border transition-colors',
                            isSaved
                              ? 'bg-thermal text-white border-thermal'
                              : 'bg-card-raised border-border-subtle text-tmuted hover:text-tprimary'
                          )}
                        >
                          <Bookmark className={clsx('w-3.5 h-3.5', isSaved && 'fill-current')} />
                        </button>

                        <div className="text-right">
                          <div className="text-lg font-bold font-mono text-thermal tabular-nums">
                            {contract.matchPct}%
                          </div>
                          <span className="micro-label text-[9px] -mt-1 block">
                            AI SKILL MATCH
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom CTA */}
                  <div className="pt-3 mt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-tmuted">
                        {contract.category}
                      </span>
                      {contract.hasApplied && (
                        <Badge
                          variant={
                            contract.applicationStatus === 'accepted'
                              ? 'success'
                              : contract.applicationStatus === 'rejected'
                              ? 'urgent'
                              : 'thermal'
                          }
                          size="xs"
                        >
                          {contract.applicationStatus === 'accepted'
                            ? 'Accepted'
                            : contract.applicationStatus === 'rejected'
                            ? 'Rejected'
                            : 'Applied'}
                        </Badge>
                      )}
                      {isOperator && contract.applicationsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            loadApplications(contract.jobCode || contract.id);
                            setIsReviewAppsOpen(true);
                          }}
                          className="font-mono text-[10px] px-2 py-0.5 rounded bg-thermal-tint text-thermal border border-thermal/30 hover:opacity-80"
                        >
                          {contract.applicationsCount} applicant{contract.applicationsCount > 1 ? 's' : ''}
                        </button>
                      )}
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedContractForModal(contract)}
                      iconRight={ChevronRight}
                    >
                      View contract
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
          )}

          {/* Expand More Contracts Button */}
          {!isLoading && hasMore && (
            <div className="pt-3 flex justify-center">
              <Button
                variant="outline"
                size="md"
                onClick={() => setVisibleCount((prev) => prev + 4)}
              >
                More contracts ({jobs.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>

        {/* Right Sidebar: Candidate Profile, Resume chip, Skills, Training */}
        <div className="lg:col-span-4 space-y-6">
          {/* Candidate Field Experience Card */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-semibold text-tprimary">
                Your field experience
              </h3>
              <span className="micro-label">PROFILE VERIFIED</span>
            </div>

            {/* Candidate Header */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-thermal/20 text-thermal font-mono font-bold text-base flex items-center justify-center shrink-0 border border-thermal/30">
                {userProfile.initials}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-tprimary">
                  {userProfile.name}
                </h4>
                <div className="text-xs text-tsecondary">
                  {userProfile.role} · {userProfile.experienceYears} yrs
                </div>
                <div className="text-[10px] font-mono text-tmuted">
                  {userProfile.location}
                </div>
              </div>
            </div>

            {/* Resume File Chip */}
            <div className="p-3 rounded-element bg-card-raised border border-border-subtle flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className="w-4 h-4 text-thermal shrink-0" />
                <div className="truncate">
                  <div className="font-mono font-medium text-tprimary truncate">
                    {userProfile.resumeFileName}
                  </div>
                  <div className="text-[10px] text-tmuted">
                    Parsed · {userProfile.skills.length} skills extracted · {userProfile.resumeParsedDate}
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Strength Bar */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-tsecondary">
                <span>Profile match strength</span>
                <span className="font-mono font-bold text-emerald-500 tabular-nums">
                  {userProfile.profileStrengthPct}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-card-raised border border-border-subtle overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${userProfile.profileStrengthPct}%` }}
                />
              </div>
            </div>

            {/* Update Resume Button */}
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              isLoading={isUpdatingResume}
              onClick={() => setIsResumeModalOpen(true)}
              icon={Upload}
            >
              {isUpdatingResume ? 'Extracting skills...' : 'Update resume'}
            </Button>
            {lastAiSource && (
              <div className="text-[10px] font-mono text-tmuted text-center">
                Last parsed via {lastAiSource === 'gemini' ? 'Gemini AI' : 'Fallback Engine'}
              </div>
            )}
          </Card>

          {/* Skills That Travel Well Card */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-semibold text-tprimary">
                Skills that travel well
              </h3>
              <span className="micro-label">CERTIFIED CORE</span>
            </div>

            <div className="space-y-2 text-xs">
              {topTravelSkills.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-tprimary">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  </div>
                  <span className="font-medium">{item.name}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setIsSkillsModalOpen(true)}
                className="text-xs font-mono text-thermal hover:text-thermal-hover inline-flex items-center gap-1 transition-colors"
              >
                <span>View all {userProfile.skills.length} skills</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Card>

          {/* Green Card: Upskilling / Training CTA */}
          <div className="p-4 rounded-card bg-emerald-500/10 border border-emerald-500/25 space-y-2">
            <h4 className="text-sm font-semibold text-tprimary">
              One skill. More open doors.
            </h4>
            <p className="text-xs text-tsecondary leading-relaxed">
              Adding <span className="font-semibold text-tprimary">Orbital welding</span> or <span className="font-semibold text-tprimary">Two-phase immersion</span> qualifies you for +6 high-rate data center commissioning contracts.
            </p>
            <a
              href="#training"
              onClick={(e) => {
                e.preventDefault();
                setIsResumeModalOpen(true);
              }}
              className="text-xs font-mono font-medium text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1 transition-colors pt-1"
            >
              <span>Explore training partners ↗</span>
            </a>
          </div>

          {/* Guidance Footnote */}
          <p className="text-[11px] text-tmuted leading-relaxed">
            Skill matches are guidance, not hiring decisions. Employers verify credentials, safety records, and local trade union affiliations.
          </p>
        </div>
      </div>

      {/* Contract Detail & Apply Modal */}
      <ContractModal
        isOpen={Boolean(selectedContractForModal)}
        onClose={() => setSelectedContractForModal(null)}
        contract={selectedContractForModal}
      />

      {/* Operator: Post Job Contract Modal */}
      <Modal
        isOpen={isPostJobOpen}
        onClose={() => setIsPostJobOpen(false)}
        title="Post Green Infrastructure Contract"
        subtitle="Publish a commissioning or hydronic contract for certified technicians"
        size="md"
        ariaLabel="Post Job Contract Modal"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setJobFormError('');
            if (!jobForm.title.trim() || jobForm.description.trim().length < 10) {
              setJobFormError('Please provide a title and description (min 10 characters).');
              return;
            }
            setIsPostingJob(true);
            try {
              await postJob({
                ...jobForm,
                rateMin: Number(jobForm.rateMin) || 60,
                rateMax: Number(jobForm.rateMax) || 85,
              });
              setIsPostJobOpen(false);
              setJobForm((prev) => ({ ...prev, title: '', description: '' }));
            } catch (err) {
              setJobFormError(err.message || 'Could not post job contract.');
            } finally {
              setIsPostingJob(false);
            }
          }}
          className="space-y-3.5 text-xs"
        >
          <Input
            label="Contract Title"
            placeholder="e.g., Direct-to-Chip CDU Commissioning Lead"
            value={jobForm.title}
            onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Facility / Company"
              value={jobForm.company}
              onChange={(e) => setJobForm((p) => ({ ...p, company: e.target.value }))}
              required
            />
            <Input
              label="City / Location"
              value={jobForm.city}
              onChange={(e) => setJobForm((p) => ({ ...p, city: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-tsecondary block mb-1">Category</label>
              <select
                value={jobForm.category}
                onChange={(e) => setJobForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full bg-card border border-border-subtle rounded-element px-2.5 py-2 text-xs text-tprimary"
              >
                {JOB_CATEGORIES.filter((c) => c !== 'All contracts').map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-tsecondary block mb-1">Type</label>
              <select
                value={jobForm.contractType}
                onChange={(e) => setJobForm((p) => ({ ...p, contractType: e.target.value }))}
                className="w-full bg-card border border-border-subtle rounded-element px-2.5 py-2 text-xs text-tprimary"
              >
                <option value="Contract">Contract</option>
                <option value="Full-time">Full-time</option>
              </select>
            </div>
            <Input
              label="Min $/hr"
              type="number"
              value={jobForm.rateMin}
              onChange={(e) => setJobForm((p) => ({ ...p, rateMin: e.target.value }))}
            />
            <Input
              label="Max $/hr"
              type="number"
              value={jobForm.rateMax}
              onChange={(e) => setJobForm((p) => ({ ...p, rateMax: e.target.value }))}
            />
          </div>
          <Input
            label="Required Skills (comma-separated)"
            value={jobForm.requiredSkills}
            onChange={(e) => setJobForm((p) => ({ ...p, requiredSkills: e.target.value }))}
          />
          <div>
            <label className="text-xs font-medium text-tsecondary block mb-1">Scope & Description</label>
            <textarea
              rows={3}
              value={jobForm.description}
              onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe commissioning scope, hydronic loop specs, and safety requirements..."
              className="w-full bg-card border border-border-subtle rounded-element p-2.5 text-xs text-tprimary placeholder:text-tmuted focus:outline-none focus:border-thermal"
            />
          </div>
          {jobFormError && (
            <div className="text-rose-500 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{jobFormError}</span>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsPostJobOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isPostingJob}>
              Publish Contract
            </Button>
          </div>
        </form>
      </Modal>

      {/* Operator: Review Technician Applications Modal */}
      <Modal
        isOpen={isReviewAppsOpen}
        onClose={() => setIsReviewAppsOpen(false)}
        title="Technician Applications"
        subtitle="Review incoming applications and accept or reject candidates"
        size="lg"
        ariaLabel="Review Applications Modal"
      >
        <div className="space-y-3 text-xs max-h-[65vh] overflow-y-auto pr-1">
          {isLoadingApplications ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-8 text-tmuted">
              No technician applications submitted yet.
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app._id}
                className="p-3.5 rounded-card bg-card-raised border border-border-subtle space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-tprimary text-sm">
                        {app.applicantName}
                      </span>
                      <span className="font-mono text-[10px] text-tmuted">
                        {app.referenceId}
                      </span>
                    </div>
                    <div className="text-[11px] text-tsecondary">
                      {app.applicantEmail} · For{' '}
                      <span className="font-medium text-tprimary">
                        {app.job?.title || app.jobCode}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-bold text-thermal">
                      {app.matchPct}% match
                    </span>
                    <Badge
                      variant={
                        app.status === 'accepted'
                          ? 'success'
                          : app.status === 'rejected'
                          ? 'urgent'
                          : 'neutral'
                      }
                      size="xs"
                    >
                      {app.status}
                    </Badge>
                  </div>
                </div>

                {app.coverNote && (
                  <p className="text-[11px] text-tsecondary bg-card p-2 rounded border border-border-subtle">
                    "{app.coverNote}"
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={app.status === 'rejected'}
                    onClick={() => reviewApplication(app._id, 'rejected')}
                    icon={XCircle}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={app.status === 'accepted'}
                    onClick={() => reviewApplication(app._id, 'accepted')}
                    icon={CheckCircle2}
                  >
                    Accept
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Resume Upload / AI Compatibility Modal */}
      <Modal
        isOpen={isResumeModalOpen}
        onClose={() => setIsResumeModalOpen(false)}
        title="Analyze Resume & Extract Skills"
        subtitle="Paste your resume summary or upload a text resume to re-rank contract compatibility"
        size="md"
        ariaLabel="Analyze Resume Modal"
      >
        <form onSubmit={handleResumeSubmit} noValidate className="space-y-4 text-xs">
          <Input
            label="Resume Document Name"
            value={resumeFileName}
            onChange={(e) => {
              setResumeFileName(e.target.value);
              setResumeErrors((prev) => ({ ...prev, fileName: '' }));
            }}
            error={resumeErrors.fileName}
          />

          <div className="space-y-1.5">
            <label htmlFor={resumeTextId} className="text-xs font-medium text-tsecondary block">
              Resume Skills & Experience Text
            </label>
            <textarea
              id={resumeTextId}
              rows={5}
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                setResumeErrors((prev) => ({ ...prev, resumeText: '' }));
              }}
              aria-invalid={Boolean(resumeErrors.resumeText)}
              aria-describedby={resumeErrors.resumeText ? resumeErrId : undefined}
              placeholder="Paste certifications, cooling/hydronic experience, or upload a .txt file..."
              className={clsx(
                'w-full bg-card border rounded-element p-3 text-xs text-tprimary focus:outline-none focus:ring-1',
                resumeErrors.resumeText
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-border-subtle focus:border-thermal focus:ring-thermal'
              )}
            />
            {resumeErrors.resumeText && (
              <span id={resumeErrId} className="text-[11px] text-rose-500 font-medium block">
                {resumeErrors.resumeText}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-subtle">
            <Button variant="outline" size="sm" onClick={() => setIsResumeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isUpdatingResume} icon={Upload}>
              Analyze Compatibility
            </Button>
          </div>
        </form>
      </Modal>

      {/* View All Candidate Skills Modal */}
      <Modal
        isOpen={isSkillsModalOpen}
        onClose={() => setIsSkillsModalOpen(false)}
        title={`Extracted Skills for ${userProfile.name}`}
        subtitle={`14 verified competencies parsed from ${userProfile.resumeFileName}`}
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-2">
            {userProfile.skills.map((s, idx) => (
              <span
                key={idx}
                className="font-mono text-xs px-3 py-1.5 rounded-element bg-card-raised border border-border-subtle text-tprimary"
              >
                {s}
              </span>
            ))}
          </div>

          <div className="pt-3 border-t border-border-subtle">
            <div className="micro-label mb-2">VERIFIED CERTIFICATIONS</div>
            <ul className="space-y-1.5 text-tsecondary">
              {userProfile.certifications.map((c, i) => (
                <li key={i} className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>

      {/* Saved Jobs Drawer */}
      <Drawer
        isOpen={isSavedDrawerOpen}
        onClose={() => setIsSavedDrawerOpen(false)}
        title="Saved Contracts"
        subtitle={`Tracking ${savedJobs.length} saved infrastructure jobs`}
        width="md"
        ariaLabel="Saved Contracts Drawer"
      >
        <div className="space-y-4 text-xs">
          {savedJobs.length === 0 ? (
            <div className="py-12 text-center text-tmuted">
              No contracts bookmarked yet.
            </div>
          ) : (
            <div className="space-y-3">
              {jobs
                .filter((j) => savedJobs.includes(j.id))
                .map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-card bg-card-raised border border-border-subtle space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-tmuted">
                        {job.id}
                      </span>
                      <span className="font-mono font-bold text-thermal">
                        {job.matchPct}% MATCH
                      </span>
                    </div>

                    <h4 className="font-semibold text-tprimary text-sm">
                      {job.title}
                    </h4>

                    <div className="text-xs text-tsecondary">
                      {job.company} · ${job.rateMin}–${job.rateMax}/hr
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setIsSavedDrawerOpen(false);
                          setSelectedContractForModal(job);
                        }}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </Drawer>
    </div>
  );
}
