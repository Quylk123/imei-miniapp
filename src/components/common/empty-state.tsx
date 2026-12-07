import { ReactNode } from "react";

interface Props {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-xxl px-base">
      {icon && (
        <div className="mb-base w-16 h-16 rounded-[20px] bg-brand-soft text-brand flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="text-[18px] leading-[1.3] font-bold tracking-[-0.2px] text-ink">
        {title}
      </div>
      {description && (
        <p className="text-[14px] leading-[1.5] text-muted mt-xs max-w-[280px]">
          {description}
        </p>
      )}
      {action && <div className="mt-lg">{action}</div>}
    </div>
  );
}
