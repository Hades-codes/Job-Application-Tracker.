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
          <tr className="border-b border-[#C7C4D8]/50 bg-[#F5F2FF]/80 text-xs font-semibold text-[#464555] dark:border-[#464555]/60 dark:bg-[#2A2933] dark:text-[#C7C4D8]">
            <th className="px-4 py-3">Company</th>
            <th className="px-4 py-3">Position</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Job Type</th>
            <th className="px-4 py-3">Applied Date</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#C7C4D8]/35 dark:divide-[#464555]/50">
          {applications.map((app) => (
            <tr
              key={app._id}
              className="transition duration-150 hover:bg-[#F5F2FF]/70 dark:hover:bg-[#2A2933]/60"
            >
              <td className="px-4 py-3.5 font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                <Link
                  to={`/applications/${app._id}`}
                  className="hover:text-[#3525CD] hover:underline dark:hover:text-[#C3C0FF]"
                >
                  {app.company}
                </Link>
              </td>
              <td className="px-4 py-3.5 text-[#1B1B24] dark:text-[#E4E1EE]">
                {app.position}
              </td>
              <td className="px-4 py-3.5 text-[#464555] dark:text-[#C7C4D8]">
                {app.location || '—'}
              </td>
              <td className="px-4 py-3.5 text-[#464555] dark:text-[#C7C4D8]">
                {app.jobType}
              </td>
              <td className="font-mono px-4 py-3.5 text-xs uppercase text-[#464555] tabular-nums dark:text-[#C7C4D8]">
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
                    className="rounded-[10px] p-1.5 text-[#464555] transition hover:bg-[#E3E0F4] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:bg-[#35343E] dark:hover:text-[#E4E1EE]"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onEdit(app)}
                    aria-label={`Edit ${app.company}`}
                    title="Edit application"
                    className="rounded-[10px] p-1.5 text-[#464555] transition hover:bg-[#E3E0F4] hover:text-[#3525CD] dark:text-[#C7C4D8] dark:hover:bg-[#35343E] dark:hover:text-[#C3C0FF]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(app)}
                    aria-label={`Delete ${app.company}`}
                    title="Delete application"
                    className="rounded-[10px] p-1.5 text-[#464555] transition hover:bg-[#FFDAD6] hover:text-[#BA1A1A] dark:text-[#C7C4D8] dark:hover:bg-[#93000A] dark:hover:text-[#FFDAD6]"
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
