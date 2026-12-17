import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '../ui';
import { formatDate } from '../../utils/applicationConstants.js';

export default function ApplicationTable({
  applications = [],
  onEdit,
  onDelete,
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
            <th className="px-4 py-3">Company</th>
            <th className="px-4 py-3">Position</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Job Type</th>
            <th className="px-4 py-3">Applied Date</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {applications.map((app) => (
            <tr
              key={app._id}
              className="transition duration-150 hover:bg-slate-50/80"
            >
              <td className="px-4 py-3.5 font-medium text-slate-900">
                <Link
                  to={`/applications/${app._id}`}
                  className="hover:text-indigo-600 hover:underline"
                >
                  {app.company}
                </Link>
              </td>
              <td className="px-4 py-3.5 text-slate-700">{app.position}</td>
              <td className="px-4 py-3.5 text-slate-500">
                {app.location || '—'}
              </td>
              <td className="px-4 py-3.5 text-slate-600">{app.jobType}</td>
              <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                {formatDate(app.appliedDate)}
              </td>
              <td className="px-4 py-3.5">
                <Badge variant={app.status}>{app.status}</Badge>
              </td>
              <td className="px-4 py-3.5">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    to={`/applications/${app._id}`}
                    aria-label={`View ${app.company} details`}
                    title="View application details"
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onEdit(app)}
                    aria-label={`Edit ${app.company}`}
                    title="Edit application"
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(app)}
                    aria-label={`Delete ${app.company}`}
                    title="Delete application"
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
