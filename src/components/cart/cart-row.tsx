import QuantityStepper from "@/components/cart/quantity-stepper";
import { formatVND } from "@/lib/format";
import type { CartItem } from "@/types";

interface Props {
  item: CartItem;
  onChangeQty: (n: number) => void;
  onRemove: () => void;
}

export default function CartRow({ item, onChangeQty, onRemove }: Props) {
  return (
    <div className="bg-surface rounded-[16px] border border-hairline-soft p-3.5 shadow-card space-y-3">
      <div className="flex items-start gap-3">
        <img
          src={item.thumbnail}
          alt={item.name}
          className="w-16 h-16 rounded-[12px] object-cover bg-surface-subtle shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="text-[14px] leading-[1.35] font-bold text-ink line-clamp-2">
            {item.name}
          </div>
          <div className="text-[12px] text-muted mt-1">Đơn giá</div>
        </div>
        <div className="text-[15px] font-bold text-brand tabular-nums shrink-0">
          {formatVND(item.unit_price)}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <QuantityStepper value={item.quantity} onChange={onChangeQty} min={1} />
        <div className="flex items-center gap-4">
          {item.quantity > 1 && (
            <span className="text-[12px] text-muted tabular-nums">
              Tổng: <strong className="text-ink">{formatVND(item.unit_price * item.quantity)}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="text-[13px] font-semibold text-danger active:opacity-70"
          >
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}
