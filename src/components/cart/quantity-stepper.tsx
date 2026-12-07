import { Add, Minus } from "iconsax-react";

interface Props {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}

/** Pill stepper chuẩn Figma VT88 (`26:308`): nền xanh nhạt, icon brand. */
export default function QuantityStepper({ value, onChange, min = 0, max = 99 }: Props) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <div className="inline-flex items-center h-9 px-2 rounded-full bg-brand-soft border border-hairline-soft gap-3">
      <button
        type="button"
        onClick={dec}
        disabled={value <= min}
        aria-label="Giảm"
        className="w-6 h-6 rounded-full text-brand flex items-center justify-center disabled:text-muted-soft active:bg-brand/10"
      >
        <Minus size={14} variant="Linear" />
      </button>
      <span className="text-[14px] leading-none font-bold text-ink min-w-[18px] text-center tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={inc}
        disabled={value >= max}
        aria-label="Tăng"
        className="w-6 h-6 rounded-full text-brand flex items-center justify-center disabled:text-muted-soft active:bg-brand/10"
      >
        <Add size={14} variant="Linear" />
      </button>
    </div>
  );
}
