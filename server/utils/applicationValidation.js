import mongoose from 'mongoose';
import {
  APPLICATION_STATUSES,
  JOB_SOURCES,
  JOB_TYPES,
} from '../models/Application.js';
import { ApiError } from './apiError.js';

const STRING_FIELDS = [
  'company',
  'position',
  'location',
  'jobType',
  'source',
  'status',
  'jobUrl',
  'recruiterName',
  'recruiterEmail',
  'notes',
];

const DATE_FIELDS = ['appliedDate', 'responseDate', 'interviewDate'];

const ALLOWED_FIELDS = [...STRING_FIELDS, ...DATE_FIELDS];

export const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const validateObjectId = (id, label = 'application') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID format`);
  }
};

export const toUtcDayTimestamp = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
};

export const assertChronologicalResponseDate = (appliedDate, responseDate) => {
  if (!appliedDate || !responseDate) return;
  const appliedDay = toUtcDayTimestamp(appliedDate);
  const responseDay = toUtcDayTimestamp(responseDate);
  if (appliedDay !== null && responseDay !== null && responseDay < appliedDay) {
    throw new ApiError(400, 'Response date cannot be earlier than applied date');
  }
};

export const pickApplicationPayload = (body, { isUpdate = false } = {}) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object');
  }

  const payload = {};

  for (const field of ALLOWED_FIELDS) {
    if (!(field in body)) continue;
    const rawValue = body[field];

    if (STRING_FIELDS.includes(field)) {
      if (rawValue === null || rawValue === undefined) {
        if (
          field === 'company' ||
          field === 'position' ||
          field === 'status' ||
          field === 'jobType'
        ) {
          throw new ApiError(400, `${field} cannot be empty`);
        }
        payload[field] = '';
        continue;
      }

      if (typeof rawValue !== 'string') {
        throw new ApiError(400, `${field} must be a string`);
      }

      const trimmed = rawValue.trim();

      if ((field === 'company' || field === 'position') && !trimmed) {
        throw new ApiError(
          400,
          field === 'company' ? 'Company name is required' : 'Job position is required'
        );
      }

      if (field === 'jobType' && !JOB_TYPES.includes(trimmed)) {
        throw new ApiError(
          400,
          `Job type must be one of: ${JOB_TYPES.join(', ')}`
        );
      }

      if (field === 'source' && trimmed && !JOB_SOURCES.includes(trimmed)) {
        throw new ApiError(
          400,
          `Source must be one of: ${JOB_SOURCES.join(', ')}`
        );
      }

      if (field === 'status' && !APPLICATION_STATUSES.includes(trimmed)) {
        throw new ApiError(
          400,
          `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`
        );
      }

      payload[field] = trimmed;
      continue;
    }

    // Date fields
    if (rawValue === null || rawValue === '') {
      if (field === 'appliedDate') {
        throw new ApiError(400, 'Applied date must be a valid date');
      }
      payload[field] = null;
      continue;
    }

    if (typeof rawValue !== 'string' && !(rawValue instanceof Date)) {
      throw new ApiError(400, `${field} must be a valid date string`);
    }

    const parsedDate = new Date(rawValue);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new ApiError(400, `${field} must be a valid date`);
    }
    payload[field] = parsedDate;
  }

  if (!isUpdate) {
    if (!payload.company) {
      throw new ApiError(400, 'Company name is required');
    }
    if (!payload.position) {
      throw new ApiError(400, 'Job position is required');
    }
    if (payload.responseDate) {
      assertChronologicalResponseDate(
        payload.appliedDate || new Date(),
        payload.responseDate
      );
    }
  } else {
    if (Object.keys(payload).length === 0) {
      throw new ApiError(400, 'No valid fields provided for update');
    }
    if (payload.appliedDate && payload.responseDate) {
      assertChronologicalResponseDate(payload.appliedDate, payload.responseDate);
    }
  }

  return payload;
};
