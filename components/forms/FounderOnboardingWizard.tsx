'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Upload,
  FileText,
  ImageIcon,
  AlertCircle,
  Rocket,
  DollarSign,
  Link as LinkIcon,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { profileService } from '@/services/profile.service';
import { extractError } from '@/services/api';
import type { FounderSector, FounderStage, FounderProfilePayload } from '@/types';

// ── Constants ──────────────────────────────────────────────────────────────

const SECTORS: { value: FounderSector; label: string }[] = [
  { value: 'fintech',    label: 'Fintech' },
  { value: 'healthtech', label: 'Health Tech' },
  { value: 'edtech',     label: 'EdTech' },
  { value: 'saas',       label: 'SaaS' },
  { value: 'ecommerce',  label: 'E-Commerce' },
  { value: 'ai-ml',      label: 'AI / ML' },
  { value: 'cleantech',  label: 'Clean Tech' },
  { value: 'proptech',   label: 'PropTech' },
  { value: 'legaltech',  label: 'LegalTech' },
  { value: 'deeptech',   label: 'Deep Tech' },
  { value: 'other',      label: 'Other' },
];

const STAGES: { value: FounderStage; label: string; sub: string }[] = [
  { value: 'idea',     label: 'Idea',     sub: 'Pre-product, concept stage' },
  { value: 'pre-seed', label: 'Pre-Seed', sub: 'Building MVP, early team' },
  { value: 'seed',     label: 'Seed',     sub: 'MVP live, initial traction' },
  { value: 'series-a', label: 'Series A', sub: 'Scaling with proven model' },
  { value: 'series-b', label: 'Series B', sub: 'Rapid growth, expanding' },
  { value: 'growth',   label: 'Growth',   sub: 'Market leader, optimising' },
];

const STEPS = [
  { label: 'Basic Info',       icon: Rocket },
  { label: 'Funding Details',  icon: DollarSign },
  { label: 'Media & Links',    icon: LinkIcon },
];

// ── Cloudinary upload ──────────────────────────────────────────────────────

const CLOUD_NAME   = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

async function uploadToCloudinary(
  file: File,
  resourceType: 'image' | 'raw',
): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      'Cloudinary is not configured. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and ' +
      'NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET to your .env.local file.',
    );
  }

  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', UPLOAD_PRESET);
  body.append('folder', 'matchfund');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
    { method: 'POST', body },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: { message?: string } }).error?.message ?? 'Upload failed');
  }

  const result = await res.json();
  return (result as { secure_url: string }).secure_url;
}

// ── Form state ─────────────────────────────────────────────────────────────

interface WizardState {
  // Step 1 — Basic Info
  startupName: string;
  sector:      string;
  location:    string;
  bio:         string;
  // Step 2 — Funding Details
  stage:            string;
  fundingRequested: string;
  tractionUsers:    string;
  tractionRevenue:  string;
  tractionMrr:      string;
  teamSize:         string;
  teamDescription:  string;
  // Step 3 — Media & Links
  pitchDeckURL:       string;
  profilePictureURL:  string;   // UI preview only — no backend field yet
  website:            string;
  linkedIn:           string;
}

type WizardAction = { field: keyof WizardState; value: string };

const INITIAL_STATE: WizardState = {
  startupName: '', sector: '', location: '', bio: '',
  stage: '', fundingRequested: '', tractionUsers: '', tractionRevenue: '',
  tractionMrr: '', teamSize: '', teamDescription: '',
  pitchDeckURL: '', profilePictureURL: '', website: '', linkedIn: '',
};

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  return { ...state, [action.field]: action.value };
}

// ── Payload builder ────────────────────────────────────────────────────────

function buildPayload(s: WizardState): FounderProfilePayload {
  const p: FounderProfilePayload = {};

  if (s.startupName.trim()) p.startupName = s.startupName.trim();
  if (s.sector)             p.sector      = s.sector as FounderSector;
  if (s.location.trim())    p.location    = s.location.trim();
  if (s.bio.trim())         p.bio         = s.bio.trim();
  if (s.stage)              p.stage       = s.stage as FounderStage;
  if (s.pitchDeckURL)       p.pitchDeckURL = s.pitchDeckURL;
  if (s.website.trim())     p.website     = s.website.trim();
  if (s.linkedIn.trim())    p.linkedIn    = s.linkedIn.trim();

  const funding = parseFloat(s.fundingRequested);
  if (!isNaN(funding) && funding >= 0) p.fundingRequested = funding;

  const traction: NonNullable<FounderProfilePayload['traction']> = {};
  const u = parseFloat(s.tractionUsers);
  const r = parseFloat(s.tractionRevenue);
  const m = parseFloat(s.tractionMrr);
  if (!isNaN(u)) traction.users   = u;
  if (!isNaN(r)) traction.revenue = r;
  if (!isNaN(m)) traction.mrr     = m;
  if (Object.keys(traction).length) p.traction = traction;

  const teamInfo: NonNullable<FounderProfilePayload['teamInfo']> = {};
  const size = parseInt(s.teamSize, 10);
  if (!isNaN(size) && size >= 1)     teamInfo.size        = size;
  if (s.teamDescription.trim())       teamInfo.description = s.teamDescription.trim();
  if (Object.keys(teamInfo).length)   p.teamInfo = teamInfo;

  return p;
}

// ── Sub-components ─────────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  );
}

function FormField({
  label, required, error, hint, children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex gap-0.5">
        {label}
        {required && <span className="text-red-500">*</span>}
      </Label>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
      {children}
      <FieldError message={error} />
    </div>
  );
}

// Styled native <select> that matches the Input component visuals
function Select({
  value, onChange, placeholder, children, error,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
  error?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'flex h-9 w-full appearance-none rounded-md border bg-white px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1',
        error ? 'border-red-300' : 'border-slate-200',
        !value && 'text-slate-400',
      )}
    >
      <option value="" disabled>{placeholder}</option>
      {children}
    </select>
  );
}

// Drag-and-drop / click file uploader
function FileUploadField({
  label,
  hint,
  accept,
  resourceType,
  currentURL,
  onUploaded,
  icon: Icon,
}: {
  label:        string;
  hint:         string;
  accept:       string;
  resourceType: 'image' | 'raw';
  currentURL:   string;
  onUploaded:   (url: string) => void;
  icon:         React.ElementType;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File) => {
    setUploadError(null);
    setFileName(file.name);
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file, resourceType);
      onUploaded(url);
    } catch (err) {
      setUploadError(extractError(err));
      setFileName(null);
    } finally {
      setUploading(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <p className="text-xs text-slate-400">{hint}</p>

      {/* Drop zone */}
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
          dragging ? 'border-indigo-400 bg-indigo-50'
            : currentURL ? 'border-emerald-300 bg-emerald-50'
            : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white',
          uploading && 'cursor-wait opacity-70',
        )}
      >
        {uploading ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-500">Uploading…</p>
          </>
        ) : currentURL ? (
          <>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100">
              <Check className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="text-sm font-medium text-emerald-700">
              {fileName ?? 'File uploaded'}
            </p>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onUploaded(''); setFileName(null); }}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-500"
            >
              <X className="h-3 w-3" /> Remove
            </button>
          </>
        ) : (
          <>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
              <Icon className="h-5 w-5 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                Click to upload or drag &amp; drop
              </p>
              <p className="text-xs text-slate-400">{hint}</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
              <Upload className="h-3.5 w-3.5" />
              Choose file
            </div>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onInputChange}
        className="hidden"
      />

      {uploadError && <FieldError message={uploadError} />}
    </div>
  );
}

// ── Step components ────────────────────────────────────────────────────────

function Step1BasicInfo({
  state,
  errors,
  dispatch,
}: {
  state:    WizardState;
  errors:   Partial<Record<keyof WizardState, string>>;
  dispatch: React.Dispatch<WizardAction>;
}) {
  const set = (field: keyof WizardState) => (
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      dispatch({ field, value: e.target.value })
  );

  return (
    <div className="space-y-5">
      <FormField label="Startup Name" required error={errors.startupName}>
        <Input
          value={state.startupName}
          onChange={set('startupName')}
          placeholder="e.g. AcmeCorp"
          maxLength={100}
        />
      </FormField>

      <FormField label="Industry / Sector" required error={errors.sector}>
        <Select
          value={state.sector}
          onChange={(v) => dispatch({ field: 'sector', value: v })}
          placeholder="Select your sector"
          error={!!errors.sector}
        >
          {SECTORS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Location"
        hint="City, Country — helps match with local investors"
      >
        <Input
          value={state.location}
          onChange={set('location')}
          placeholder="e.g. Berlin, Germany"
          maxLength={100}
        />
      </FormField>

      <FormField
        label="One-liner pitch"
        hint="One sentence that captures what your startup does"
      >
        <Textarea
          value={state.bio}
          onChange={set('bio')}
          placeholder="We help X do Y by doing Z — market size, traction, why now."
          rows={3}
          maxLength={1000}
          className="resize-none"
        />
        <p className="mt-1 text-right text-[10px] text-slate-400">
          {state.bio.length} / 1000
        </p>
      </FormField>
    </div>
  );
}

function Step2FundingDetails({
  state,
  errors,
  dispatch,
}: {
  state:    WizardState;
  errors:   Partial<Record<keyof WizardState, string>>;
  dispatch: React.Dispatch<WizardAction>;
}) {
  const setNum = (field: keyof WizardState) => (
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Allow empty string or valid positive numbers
      const v = e.target.value;
      if (v === '' || /^\d*\.?\d*$/.test(v)) dispatch({ field, value: v });
    }
  );

  return (
    <div className="space-y-5">
      {/* Stage selector as cards */}
      <FormField label="Current Stage" required error={errors.stage}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STAGES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => dispatch({ field: 'stage', value: s.value })}
              className={cn(
                'flex flex-col rounded-lg border-2 p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                state.stage === s.value
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-slate-200 bg-white hover:border-slate-300',
              )}
            >
              <span className="text-sm font-semibold text-slate-900">{s.label}</span>
              <span className="mt-0.5 text-[11px] leading-tight text-slate-500">{s.sub}</span>
            </button>
          ))}
        </div>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Funding Requested (USD)"
          hint="How much are you raising?"
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
            <Input
              value={state.fundingRequested}
              onChange={setNum('fundingRequested')}
              placeholder="500000"
              className="pl-6"
            />
          </div>
        </FormField>

        <FormField
          label="Team Size"
          hint="Total number of people"
        >
          <Input
            value={state.teamSize}
            onChange={setNum('teamSize')}
            placeholder="e.g. 4"
          />
        </FormField>
      </div>

      {/* Traction */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="mb-3 text-sm font-semibold text-slate-700">Traction (optional)</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Current Users">
            <Input
              value={state.tractionUsers}
              onChange={setNum('tractionUsers')}
              placeholder="e.g. 2000"
            />
          </FormField>
          <FormField label="Monthly Revenue ($)">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
              <Input
                value={state.tractionRevenue}
                onChange={setNum('tractionRevenue')}
                placeholder="12000"
                className="pl-6"
              />
            </div>
          </FormField>
          <FormField label="MRR ($)">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
              <Input
                value={state.tractionMrr}
                onChange={setNum('tractionMrr')}
                placeholder="12000"
                className="pl-6"
              />
            </div>
          </FormField>
        </div>
      </div>

      <FormField
        label="Team Description"
        hint="Brief overview of your team's background and expertise"
      >
        <Textarea
          value={state.teamDescription}
          onChange={(e) => dispatch({ field: 'teamDescription', value: e.target.value })}
          placeholder="Ex-Google engineer, serial founder, 10+ years in finance…"
          rows={2}
          maxLength={500}
          className="resize-none"
        />
      </FormField>
    </div>
  );
}

function Step3Media({
  state,
  dispatch,
}: {
  state:    WizardState;
  dispatch: React.Dispatch<WizardAction>;
}) {
  const setField = (field: keyof WizardState) => (value: string) =>
    dispatch({ field, value });

  return (
    <div className="space-y-6">
      {/* Profile picture */}
      <div>
        <FileUploadField
          label="Profile / Startup Photo"
          hint="PNG, JPG up to 5 MB — shown on your public profile"
          accept="image/png,image/jpeg,image/webp"
          resourceType="image"
          currentURL={state.profilePictureURL}
          onUploaded={setField('profilePictureURL')}
          icon={ImageIcon}
        />
        {state.profilePictureURL && (
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={state.profilePictureURL}
              alt="Profile preview"
              className="h-14 w-14 rounded-full object-cover ring-2 ring-indigo-200"
            />
            <p className="text-xs text-slate-500">Preview — saved to your form.</p>
          </div>
        )}
      </div>

      {/* Pitch deck */}
      <FileUploadField
        label="Pitch Deck"
        hint="PDF only, max 10 MB — stored securely via Cloudinary"
        accept="application/pdf"
        resourceType="raw"
        currentURL={state.pitchDeckURL}
        onUploaded={setField('pitchDeckURL')}
        icon={FileText}
      />
      {state.pitchDeckURL && (
        <a
          href={state.pitchDeckURL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline"
        >
          <FileText className="h-3.5 w-3.5" />
          View uploaded deck
        </a>
      )}

      {/* Links */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Website" hint="https://…">
          <Input
            value={state.website}
            onChange={(e) => dispatch({ field: 'website', value: e.target.value })}
            placeholder="https://yourcompany.com"
            type="url"
          />
        </FormField>
        <FormField label="LinkedIn" hint="Your personal or company page">
          <Input
            value={state.linkedIn}
            onChange={(e) => dispatch({ field: 'linkedIn', value: e.target.value })}
            placeholder="https://linkedin.com/in/you"
            type="url"
          />
        </FormField>
      </div>
    </div>
  );
}

// ── Step indicator ─────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="mb-8">
      {/* Progress bar */}
      <div className="relative mb-6">
        <div className="absolute top-4 left-0 h-0.5 w-full bg-slate-200" />
        <div
          className="absolute top-4 left-0 h-0.5 bg-indigo-600 transition-all duration-500"
          style={{ width: `${((current - 1) / (STEPS.length - 1)) * 100}%` }}
        />
        {/* Step circles */}
        <div className="relative flex justify-between">
          {STEPS.map((step, i) => {
            const idx      = i + 1;
            const done     = idx < current;
            const active   = idx === current;
            const Icon     = step.icon;
            return (
              <div key={step.label} className="flex flex-col items-center gap-2">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-300',
                    done   && 'border-indigo-600 bg-indigo-600 text-white',
                    active && 'border-indigo-600 bg-white text-indigo-600 shadow-md shadow-indigo-100',
                    !done && !active && 'border-slate-300 bg-white text-slate-400',
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span
                  className={cn(
                    'hidden text-xs font-medium sm:block',
                    active   ? 'text-indigo-700'
                      : done ? 'text-slate-600'
                              : 'text-slate-400',
                  )}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Current step label */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-500">
          Step {current} of {STEPS.length}
        </p>
        <h2 className="mt-0.5 text-xl font-bold text-slate-900">
          {STEPS[current - 1].label}
        </h2>
      </div>
    </div>
  );
}

// ── Success screen ─────────────────────────────────────────────────────────

function SuccessScreen({ onGoToMatches }: { onGoToMatches: () => void }) {
  return (
    <div className="flex flex-col items-center gap-5 py-10 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 ring-8 ring-emerald-50">
        <Check className="h-10 w-10 text-emerald-600" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Profile Complete!</h2>
        <p className="mt-2 text-slate-500">
          Your founder profile is live. We&apos;re already scanning for your best investor matches.
        </p>
      </div>
      <Button onClick={onGoToMatches} size="lg" className="mt-2 gap-2">
        View my matches <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

// ── Validation ─────────────────────────────────────────────────────────────

function validateStep(step: number, state: WizardState): Partial<Record<keyof WizardState, string>> {
  const e: Partial<Record<keyof WizardState, string>> = {};
  if (step === 1) {
    if (!state.startupName.trim()) e.startupName = 'Startup name is required';
    if (!state.sector)             e.sector      = 'Please select a sector';
  }
  if (step === 2) {
    if (!state.stage) e.stage = 'Please select your current stage';
  }
  return e;
}

// ── Main wizard ────────────────────────────────────────────────────────────

export default function FounderOnboardingWizard() {
  const router = useRouter();

  const [state, dispatch]   = useReducer(wizardReducer, INITIAL_STATE);
  const [step, setStep]     = useState(1);
  const [errors, setErrors] = useState<Partial<Record<keyof WizardState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone]     = useState(false);
  const [profileExists, setProfileExists] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load existing profile on mount
  useEffect(() => {
    profileService.getFounderProfile()
      .then((profile) => {
        if (!profile) return;
        setProfileExists(true);
        // Pre-fill form with existing data
        const s = profile;
        if (s.startupName) dispatch({ field: 'startupName',      value: s.startupName });
        if (s.sector)       dispatch({ field: 'sector',           value: s.sector });
        if (s.location)     dispatch({ field: 'location',         value: s.location });
        if (s.bio)          dispatch({ field: 'bio',              value: s.bio });
        if (s.stage)        dispatch({ field: 'stage',            value: s.stage });
        if (s.pitchDeckURL) dispatch({ field: 'pitchDeckURL',     value: s.pitchDeckURL });
        if (s.website)      dispatch({ field: 'website',          value: s.website });
        if (s.linkedIn)     dispatch({ field: 'linkedIn',         value: s.linkedIn });
        if (s.fundingRequested != null)
          dispatch({ field: 'fundingRequested', value: String(s.fundingRequested) });
        if (s.traction?.users != null)
          dispatch({ field: 'tractionUsers',   value: String(s.traction.users) });
        if (s.traction?.revenue != null)
          dispatch({ field: 'tractionRevenue', value: String(s.traction.revenue) });
        if (s.traction?.mrr != null)
          dispatch({ field: 'tractionMrr',     value: String(s.traction.mrr) });
        if (s.teamInfo?.size != null)
          dispatch({ field: 'teamSize',        value: String(s.teamInfo.size) });
        if (s.teamInfo?.description)
          dispatch({ field: 'teamDescription', value: s.teamInfo.description });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goNext = () => {
    const errs = validateStep(step, state);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    const errs = validateStep(step, state);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const payload = buildPayload(state);
      console.log('[Onboarding] Submitting profile payload:', payload);
      await profileService.saveFounderProfile(payload, profileExists);
      console.log('[Onboarding] Profile saved successfully');
      setDone(true);
    } catch (err) {
      const msg = extractError(err);
      console.error('[Onboarding] Submit failed:', msg, err);
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (done) {
    return <SuccessScreen onGoToMatches={() => router.push('/dashboard/matches')} />;
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <StepIndicator current={step} />

      {/* Step content */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {step === 1 && (
          <Step1BasicInfo state={state} errors={errors} dispatch={dispatch} />
        )}
        {step === 2 && (
          <Step2FundingDetails state={state} errors={errors} dispatch={dispatch} />
        )}
        {step === 3 && (
          <Step3Media state={state} dispatch={dispatch} />
        )}

        {/* Inline submit error */}
        {submitError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm text-red-700">{submitError}</p>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5">
          <Button
            type="button"
            variant="ghost"
            onClick={goBack}
            disabled={step === 1}
            className="gap-1.5"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            {/* Dot indicators for mobile */}
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-all sm:hidden',
                  i + 1 === step ? 'w-4 bg-indigo-600' : 'w-1.5 bg-slate-300',
                )}
              />
            ))}
          </div>

          {step < STEPS.length ? (
            <Button type="button" onClick={goNext} className="gap-1.5">
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="gap-1.5"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Saving…' : profileExists ? 'Update Profile' : 'Save Profile'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
