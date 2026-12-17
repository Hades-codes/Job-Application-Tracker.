import { useEffect, useState } from 'react';
import { Button, Input, Select, Textarea } from '../ui';
import {
  APPLICATION_STATUSES,
  JOB_SOURCES,
  JOB_TYPES,
  getWorkspacePreferences,
  isValidEmail,
  isValidHttpUrl,
  toDateInputValue,
} from '../../utils/applicationConstants.js';

const SOURCE_OPTIONS = [
  { value: '', label: 'Select source (optional)' },
  ...JOB_SOURCES.map((source) => ({ value: source, label: source })),
];

const getInitialState = (initialData) => {
  const { defaultJobType } = getWorkspacePreferences();
  return {
    company: initialData?.company || '',
    position: initialData?.position || '',
    location: initialData?.location || '',
    jobType: initialData?.jobType || defaultJobType,
    source: initialData?.source || '',
    status: initialData?.status || 'Applied',
    appliedDate:
      toDateInputValue(initialData?.appliedDate) ||
      new Date().toISOString().split('T')[0],
    responseDate: toDateInputValue(initialData?.responseDate),
    jobUrl: initialData?.jobUrl || '',
    recruiterName: initialData?.recruiterName || '',
    recruiterEmail: initialData?.recruiterEmail || '',
    interviewDate: toDateInputValue(initialData?.interviewDate),
    notes: initialData?.notes || '',
  };
};

export default function ApplicationForm({
  initialData = null,
  onSubmit,
  onCancel,
  isSubmitting = false,
  serverError = '',
}) {
  const [formData, setFormData] = useState(() => getInitialState(initialData));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setFormData(getInitialState(initialData));
    setErrors({});
  }, [initialData]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    const trimmedCompany = formData.company.trim();
    const trimmedPosition = formData.position.trim();
    const trimmedLocation = formData.location.trim();
    const trimmedRecruiterName = formData.recruiterName.trim();
    const trimmedNotes = formData.notes.trim();

    if (!trimmedCompany) {
      nextErrors.company = 'Company name is required';
    } else if (trimmedCompany.length > 120) {
      nextErrors.company = 'Company name cannot exceed 120 characters';
    }
    if (!trimmedPosition) {
      nextErrors.position = 'Job position is required';
    } else if (trimmedPosition.length > 120) {
      nextErrors.position = 'Job position cannot exceed 120 characters';
    }
    if (trimmedLocation.length > 120) {
      nextErrors.location = 'Location cannot exceed 120 characters';
    }
    if (!JOB_TYPES.includes(formData.jobType)) {
      nextErrors.jobType = 'Please select a valid job type';
    }
    if (formData.source && !JOB_SOURCES.includes(formData.source)) {
      nextErrors.source = 'Please select a valid job source';
    }
    if (!APPLICATION_STATUSES.includes(formData.status)) {
      nextErrors.status = 'Please select a valid application status';
    }
    if (
      !formData.appliedDate ||
      Number.isNaN(new Date(formData.appliedDate).getTime())
    ) {
      nextErrors.appliedDate = 'Please provide a valid applied date';
    }
    if (formData.responseDate) {
      const respDate = new Date(formData.responseDate);
      const appDate = new Date(formData.appliedDate);
      if (Number.isNaN(respDate.getTime())) {
        nextErrors.responseDate = 'Please provide a valid response date';
      } else if (
        !Number.isNaN(appDate.getTime()) &&
        respDate.getTime() < appDate.getTime()
      ) {
        nextErrors.responseDate =
          'Response date cannot be earlier than applied date';
      }
    }
    if (!isValidHttpUrl(formData.jobUrl)) {
      nextErrors.jobUrl = 'Please enter a valid http:// or https:// URL';
    }
    if (trimmedRecruiterName.length > 100) {
      nextErrors.recruiterName = 'Recruiter name cannot exceed 100 characters';
    }
    if (!isValidEmail(formData.recruiterEmail)) {
      nextErrors.recruiterEmail = 'Please enter a valid email address';
    }
    if (
      formData.interviewDate &&
      Number.isNaN(new Date(formData.interviewDate).getTime())
    ) {
      nextErrors.interviewDate = 'Please provide a valid interview date';
    }
    if (trimmedNotes.length > 2000) {
      nextErrors.notes = 'Notes cannot exceed 2000 characters';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    await onSubmit({
      company: formData.company.trim(),
      position: formData.position.trim(),
      location: formData.location.trim(),
      jobType: formData.jobType,
      source: formData.source,
      status: formData.status,
      appliedDate: formData.appliedDate,
      responseDate: formData.responseDate || null,
      jobUrl: formData.jobUrl.trim(),
      recruiterName: formData.recruiterName.trim(),
      recruiterEmail: formData.recruiterEmail.trim(),
      interviewDate: formData.interviewDate || null,
      notes: formData.notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && (
        <div className="rounded-xl border border-[#FFB4AB] bg-[#FFDAD6]/60 px-3.5 py-2.5 text-xs font-medium text-[#93000A] dark:border-[#93000A] dark:bg-[#93000A]/30 dark:text-[#FFDAD6]">
          {serverError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Company Name"
          required
          placeholder="e.g., Stripe"
          value={formData.company}
          onChange={handleChange('company')}
          error={errors.company}
        />
        <Input
          label="Job Position"
          required
          placeholder="e.g., Software Engineer Intern"
          value={formData.position}
          onChange={handleChange('position')}
          error={errors.position}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Location"
          placeholder="e.g., Remote or Bengaluru"
          value={formData.location}
          onChange={handleChange('location')}
          error={errors.location}
        />
        <Select
          label="Job Type"
          required
          options={JOB_TYPES}
          value={formData.jobType}
          onChange={handleChange('jobType')}
          error={errors.jobType}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Job Source"
          options={SOURCE_OPTIONS}
          value={formData.source}
          onChange={handleChange('source')}
          error={errors.source}
          helperText="Tracks which platform performs best"
        />
        <Select
          label="Application Status"
          required
          options={APPLICATION_STATUSES}
          value={formData.status}
          onChange={handleChange('status')}
          error={errors.status}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Applied Date"
          type="date"
          required
          value={formData.appliedDate}
          onChange={handleChange('appliedDate')}
          error={errors.appliedDate}
        />
        <Input
          label="First Response Date"
          type="date"
          value={formData.responseDate}
          onChange={handleChange('responseDate')}
          error={errors.responseDate}
          helperText="Optional — used for average company response time"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Job Posting URL"
          type="url"
          placeholder="https://company.com/careers/role"
          value={formData.jobUrl}
          onChange={handleChange('jobUrl')}
          error={errors.jobUrl}
        />
        <Input
          label="Interview Date"
          type="date"
          value={formData.interviewDate}
          onChange={handleChange('interviewDate')}
          error={errors.interviewDate}
          helperText="Optional — upcoming dates appear on Dashboard"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Recruiter Name"
          placeholder="Optional"
          value={formData.recruiterName}
          onChange={handleChange('recruiterName')}
          error={errors.recruiterName}
        />
        <Input
          label="Recruiter Email"
          type="email"
          placeholder="recruiter@company.com"
          value={formData.recruiterEmail}
          onChange={handleChange('recruiterEmail')}
          error={errors.recruiterEmail}
        />
      </div>

      <Textarea
        label="Notes"
        rows={3}
        placeholder="Interview topics, referral details, or follow-up reminders..."
        value={formData.notes}
        onChange={handleChange('notes')}
        error={errors.notes}
      />

      <div className="flex items-center justify-end gap-2.5 border-t border-[#C7C4D8]/40 pt-4 dark:border-[#464555]/50">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {initialData ? 'Save Changes' : 'Add Application'}
        </Button>
      </div>
    </form>
  );
}
