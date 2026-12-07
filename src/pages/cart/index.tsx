import { Bag2 } from "iconsax-react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useNavigate } from "react-router-dom";

import CartRow from "@/components/cart/cart-row";
import EmptyState from "@/components/common/empty-state";
import PageHero from "@/components/layout/page-hero";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { formatVND } from "@/lib/format";
import {
  authInitializedAtom,
  cartAtom,
  cartSubtotalAtom,
  customerAtom,
  removeFromCartAtom,
  updateCartQtyAtom,
} from "@/state/atoms";

export default function CartPage() {
  const navigate = useNavigate();
  const [cart] = useAtom(cartAtom);
  const subtotal = useAtomValue(cartSubtotalAtom);
  const updateQty = useSetAtom(updateCartQtyAtom);
  const remove = useSetAtom(removeFromCartAtom);
  const customer = useAtomValue(customerAtom);
  const authInitialized = useAtomValue(authInitializedAtom);

  const SHIPPING_FEE = cart.length > 0 ? 30000 : 0;
  const total = subtotal + SHIPPING_FEE;

  const onCheckout = () => {
    if (!customer) {
      navigate("/auth", {
        state: {
          redirectTo: "/checkout",
          reason: "Đăng nhập để xác nhận thông tin nhận hàng và thanh toán.",
        },
      });
      return;
    }
    navigate("/checkout");
  };

  if (cart.length === 0) {
    return (
      <Page hero={<PageHero title="Giỏ hàng" />}>
        <EmptyState
          icon={<Bag2 size={32} variant="Linear" />}
          title="Giỏ hàng trống"
          description="Khám phá các thiết bị và SIM ở Trang chủ rồi thêm vào giỏ."
          action={<Button onClick={() => navigate("/")}>Tiếp tục mua sắm</Button>}
        />
      </Page>
    );
  }

  return (
    <Page
      hero={
        <PageHero
          title="Giỏ hàng"
          subtitle={`${cart.length} sản phẩm`}
        />
      }
    >
      <div className="space-y-3">
        {cart.map((item) => (
          <CartRow
            key={item.product_id}
            item={item}
            onChangeQty={(q) => updateQty({ product_id: item.product_id, quantity: q })}
            onRemove={() => remove(item.product_id)}
          />
        ))}
      </div>

      <section className="mt-4 bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
        <div className="text-[16px] leading-[1.3] font-bold text-ink mb-3">
          Tóm tắt đơn hàng
        </div>
        <div className="space-y-2 text-[14px] leading-[1.4]">
          <Row label="Tạm tính" value={formatVND(subtotal)} />
          <Row label="Phí vận chuyển" value={formatVND(SHIPPING_FEE)} />
        </div>
        <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between">
          <span className="text-[15px] font-bold text-ink">Tổng cộng</span>
          <span className="text-[20px] leading-[1.2] font-bold text-brand tabular-nums">
            {formatVND(total)}
          </span>
        </div>
      </section>

      <div className="pt-5">
        <Button fullWidth onClick={onCheckout}>
          Thanh toán · {formatVND(total)}
        </Button>
        {authInitialized && !customer && (
          <p className="mt-2.5 text-center text-[13px] text-muted">
            Đăng nhập để tiếp tục thanh toán.
          </p>
        )}
      </div>
    </Page>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-ink tabular-nums">{value}</span>
    </div>
  );
}
