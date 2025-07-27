import { Edit3 } from "lucide-react";
// Define InfoItemProps here since it is not exported from ProfileView
export interface InfoItemProps {
    icon: React.ComponentType<{ size?: number; className?: string }>;
    label: string;
    value: string;
    link?: string;
}

export const InfoItem: React.FC<InfoItemProps> = ({ icon: Icon, label, value, link }) => (
    <div className="flex items-center gap-4 py-4 px-6 border-b border-gray-100 dark:border-[var(--divider)] hover:bg-gray-50 dark:hover:bg-[var(--surface-variant)] transition-colors">
        <Icon size={20} className="text-[var(--primary)] flex-shrink-0" />
        <div className="flex-1 min-w-0">
            <div className="text-sm text-gray-500 dark:text-[var(--on-surface-variant)] mb-1">{label}</div>
            {link ? (
                <a
                    href={link}
                    className="text-[var(--info)] hover:underline block truncate"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {value}
                </a>
            ) : (
                <div className="text-[var(--on-surface)] truncate">{value}</div>
            )}
        </div>
    </div>
);

// Helper for editable info item
export const EditableInfoItem: React.FC<InfoItemProps> = ({ icon: Icon, label, value, link }) => (
    <div className="flex items-center gap-4 py-3 px-6 border-b border-[var(--divider)] hover:bg-[var(--surface-variant)] group transition-colors relative">
        <Icon size={20} className="text-[var(--primary)] flex-shrink-0" />
        <div className="flex-1 min-w-0">
            <div className="text-xs text-[var(--on-surface-variant)] mb-0.5">{label}</div>
            {link ? (
                <a
                    href={link}
                    className="text-[var(--info)] hover:underline block truncate"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {value}
                </a>
            ) : (
                <div className="text-[var(--on-surface)] truncate">{value}</div>
            )}
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-[var(--pressed)] absolute right-4 top-1/2 -translate-y-1/2">
            <Edit3 size={16} className="text-[var(--on-surface-variant)]" />
        </button>
    </div>
);
