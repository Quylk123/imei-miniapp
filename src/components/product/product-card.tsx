import { useNavigate } from "react-router-dom";

import { formatVND } from "@/lib/format";
import type { Product } from "@/types";

interface Props {
  product: Product;
}

/**
 * Thẻ sản phẩm ngang chuẩn Figma VT88 (6:6 & 26:269):
 * Ảnh vuông 96px bên trái (không có nút tim), thông tin + giá xanh + CTA "Mua ngay" bên phải.
 */
export default function ProductCard({ product }: Props) {
  const navigate = useNavigate();
  const outOfStock = product.stock_quantity <= 0;

  return (
    <button
      type="button"
      onClick={() => navigate(`/products/${product.id}`)}
      className="w-full text-left bg-surface rounded-[16px] border border-hairline-soft p-3 shadow-card flex items-stretch gap-3 active:bg-surface-soft active:scale-[0.985] transition-all duration-150"
      aria-label={product.name}
    >
      <div className="relative w-24 h-24 rounded-[12px] overflow-hidden bg-surface-subtle shrink-0">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        {outOfStock && (
          <div className="absolute inset-0 bg-ink/45 flex items-center justify-center">
            <span className="bg-surface/95 text-danger-text font-bold text-[11px] px-2 py-0.5 rounded-full">
              Hết hàng
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        <div>
          <div className="text-[15px] leading-[1.3] font-bold text-ink line-clamp-1">
            {product.name}
          </div>
          {product.description && (
            <div className="text-[12px] leading-[1.4] text-muted line-clamp-2 mt-1">
              {product.description}
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[16px] leading-[1.2] font-bold text-brand tabular-nums truncate">
            {formatVND(product.price)}
          </span>
          {outOfStock ? (
            <span className="px-3 py-1.5 rounded-[10px] bg-danger-bg text-danger-text text-[12px] font-semibold shrink-0">
              Hết hàng
            </span>
          ) : (
            <span className="px-3.5 py-1.5 rounded-[10px] bg-brand text-white text-[13px] font-semibold shrink-0">
              Mua ngay
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
