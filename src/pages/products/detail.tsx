import {
  Bag2,
  DocumentDownload,
  ExportSquare,
  MessageText1,
  MoneyRecive,
  Star1,
} from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import ReferralSteps from "@/components/affiliate/referral-steps";
import ProductCard from "@/components/product/product-card";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import Sheet from "@/components/ui/sheet";
import { fetchProductById } from "@/data/supabase";
import { copyText } from "@/lib/clipboard";
import { formatRating, formatVND } from "@/lib/format";
import { buildProductShareUrl, generateQrDataUrl } from "@/lib/qr";
import { openSupportChat } from "@/lib/support";
import {
  addToCartAtom,
  cartCountAtom,
  categoriesAtom,
  customerAtom,
  productsAtom,
} from "@/state/atoms";
import type { Product } from "@/types";

async function shareProductViaZalo(product: Product, refPhone?: string) {
  try {
    const { openShareSheet } = await import("zmp-sdk");
    const desc = product.description || `Giá: ${formatVND(product.price)}`;
    const truncatedDesc = desc.length > 400 ? desc.slice(0, 397) + "..." : desc;
    const path = refPhone
      ? `/products/${product.id}?ref=${encodeURIComponent(refPhone)}`
      : `/products/${product.id}`;
    await openShareSheet({
      type: "zmp_deep_link",
      data: {
        title: product.name,
        description: truncatedDesc,
        thumbnail: product.image_url || "",
        path,
      },
    });
  } catch (err) {
    console.error("[share] Failed:", err);
  }
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [addedToast, setAddedToast] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareQrUrl, setShareQrUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  const addToCart = useSetAtom(addToCartAtom);
  const cartCount = useAtomValue(cartCountAtom);
  const categories = useAtomValue(categoriesAtom);
  const allProducts = useAtomValue(productsAtom);
  const customer = useAtomValue(customerAtom);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setSlideIdx(0);
    fetchProductById(id)
      .then(setProduct)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const shareUrl = useMemo(() => {
    if (!product) return "";
    return buildProductShareUrl(product.id, customer?.phone);
  }, [product, customer?.phone]);

  useEffect(() => {
    if (!shareOpen || !shareUrl) return;
    generateQrDataUrl(shareUrl).then(setShareQrUrl).catch(console.error);
  }, [shareOpen, shareUrl]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCat = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCat, ...others].slice(0, 2);
  }, [allProducts, product]);

  if (loading) {
    return (
      <Page noBottomNavSpace>
        <div className="py-xxl text-center text-[14px] text-muted">Đang tải...</div>
      </Page>
    );
  }

  if (!product) {
    return (
      <Page noBottomNavSpace>
        <div className="py-xxl text-center text-[14px] text-muted">
          Không tìm thấy sản phẩm.
        </div>
      </Page>
    );
  }

  const outOfStock = product.stock_quantity <= 0;
  const gallery = product.gallery?.length ? product.gallery : [product.image_url];
  const categoryName = categories.find((c) => c.id === product.category)?.name;

  const handleAddToCart = (goToCart: boolean) => {
    if (outOfStock) return;
    addToCart({
      product_id: product.id,
      name: product.name,
      thumbnail: product.image_url,
      unit_price: product.price,
      stock_quantity: product.stock_quantity,
    });
    if (goToCart) {
      navigate("/cart");
      return;
    }
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 1800);
  };

  const handleOpenShare = () => {
    setShareOpen(true);
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    const ok = await copyText(shareUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDownloadQr = () => {
    if (!shareQrUrl || !product) return;
    const a = document.createElement("a");
    a.href = shareQrUrl;
    a.download = `share-${product.id}.png`;
    a.click();
  };

  const heroGallery = (
    <div className="relative bg-surface">
      <div
        ref={galleryRef}
        onScroll={() => {
          const el = galleryRef.current;
          if (!el || el.clientWidth === 0) return;
          setSlideIdx(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
      >
        {gallery.map((src, i) => (
          <img
            key={i}
            src={src}
            alt={`${product.name} ${i + 1}`}
            className="snap-start shrink-0 w-full aspect-square object-cover bg-surface-subtle"
          />
        ))}
      </div>

      {/* Nhãn Chính hãng + bộ đếm ảnh giống Figma */}
      <span className="absolute bottom-3 left-3 bg-brand text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-card">
        Chính hãng
      </span>
      {gallery.length > 1 && (
        <span className="absolute bottom-3 right-3 bg-ink/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums">
          {slideIdx + 1}/{gallery.length}
        </span>
      )}

      {outOfStock && (
        <div className="absolute inset-0 bg-ink/45 flex items-center justify-center">
          <span className="bg-surface/95 text-danger-text font-bold text-[15px] px-5 py-2 rounded-full shadow-float">
            HẾT HÀNG
          </span>
        </div>
      )}
    </div>
  );

  return (
    <Page noPadding noBottomNavSpace hero={heroGallery} className="!pb-0">
      <div className="pb-[calc(104px+env(safe-area-inset-bottom))]">
        {/* Thông tin chính */}
        <section className="bg-surface px-base py-4 border-b border-hairline-soft">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[24px] leading-[1.2] font-bold text-brand tabular-nums">
              {formatVND(product.price)}
            </span>
            {categoryName && (
              <span className="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-[11px] font-semibold">
                {categoryName}
              </span>
            )}
          </div>

          <h1 className="text-[18px] leading-[1.35] font-bold text-ink mt-2">
            {product.name}
          </h1>

          <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
            {(() => {
              const commissionRate = product.affiliate_commission ?? 0;
              const commissionAmount =
                commissionRate > 0 ? Math.round((product.price * commissionRate) / 100) : 0;

              if (commissionRate > 0) {
                return (
                  <button
                    type="button"
                    onClick={handleOpenShare}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft border border-accent/20 px-2.5 py-1 text-[12px] font-semibold text-accent-dark active:scale-[0.98] transition-transform"
                  >
                    <MoneyRecive size={14} variant="Bold" className="text-accent shrink-0" />
                    <span className="tabular-nums">
                      Hoa hồng {commissionRate}% (+{formatVND(commissionAmount)})
                    </span>
                  </button>
                );
              }

              if (typeof product.rating === "number") {
                return (
                  <div className="flex items-center gap-1.5 text-[13px] text-ink">
                    <Star1 size={14} variant="Bold" color="#F97916" />
                    <span className="font-bold text-accent">{formatRating(product.rating)}</span>
                    <span className="text-muted">· {product.reviews_count ?? 0} đánh giá</span>
                  </div>
                );
              }

              return <span />;
            })()}

            {outOfStock ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-danger-bg text-danger-text">
                Hết hàng
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-success-bg text-success-text">
                Còn {product.stock_quantity} sản phẩm
              </span>
            )}
          </div>
        </section>

        {/* Mô tả & thông số */}
        <section className="mt-3 bg-surface px-base py-4 border-y border-hairline-soft">
          <h2 className="text-[15px] font-bold text-ink">Mô tả & thông số nổi bật</h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-body whitespace-pre-line">
            {product.description || "Đang cập nhật thông tin chi tiết sản phẩm."}
          </p>
        </section>

        {/* Cách tham gia chương trình giới thiệu */}
        <section className="mt-3 bg-surface px-base py-4 border-y border-hairline-soft">
          <h2 className="text-[15px] font-bold text-ink text-center">
            Cách tham gia chương trình giới thiệu
          </h2>
          <ReferralSteps compact className="mt-4" />
          <Button
            variant="soft"
            size="sm"
            fullWidth
            className="mt-4"
            leftIcon={<ExportSquare size={16} variant="Linear" />}
            onClick={handleOpenShare}
          >
            Chia sẻ sản phẩm
          </Button>
        </section>

        {/* Sản phẩm liên quan */}
        {relatedProducts.length > 0 && (
          <section className="mt-4 px-base">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[16px] font-bold text-ink">Sản phẩm liên quan</h2>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="text-[13px] font-semibold text-brand"
              >
                Xem thêm
              </button>
            </div>
            <div className="space-y-3">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky bottom bar chuẩn Figma (Tư vấn · Giỏ hàng · Thêm vào giỏ · Mua ngay) */}
      <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] z-30">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openSupportChat(`Mình cần tư vấn sản phẩm: ${product.name}`)}
            className="flex flex-col items-center justify-center px-2 py-1 text-ink active:text-brand shrink-0"
          >
            <MessageText1 size={20} variant="Linear" />
            <span className="text-[10px] font-medium mt-0.5">Tư vấn</span>
          </button>

          <div className="w-px h-7 bg-hairline-soft shrink-0" />

          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="relative flex flex-col items-center justify-center px-2 py-1 text-ink active:text-brand shrink-0"
          >
            <Bag2 size={20} variant="Linear" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[10px] leading-4 text-center font-bold">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
            <span className="text-[10px] font-medium mt-0.5">Giỏ hàng</span>
          </button>

          {outOfStock ? (
            <div className="flex-1 text-center py-2.5 rounded-[12px] bg-surface-subtle text-muted font-semibold text-[14px]">
              Hết hàng
            </div>
          ) : (
            <>
              <Button
                variant="soft"
                size="sm"
                className="flex-1 whitespace-nowrap !px-3"
                onClick={() => handleAddToCart(false)}
              >
                {addedToast ? "Đã thêm ✓" : "Thêm vào giỏ"}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 whitespace-nowrap !px-3"
                onClick={() => handleAddToCart(true)}
              >
                Mua ngay
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Bottom Sheet Chia sẻ sản phẩm */}
      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title="Cách tham gia">
        <div className="px-base pb-base">
          <ReferralSteps compact animated />

          <div className="mt-5 flex flex-col items-center">
            <div className="vt88-qr-pop p-[3px] rounded-[20px] bg-gradient-to-br from-brand to-brand-sky shadow-card">
              <div className="bg-surface rounded-[17px] p-3">
                {shareQrUrl ? (
                  <img
                    src={shareQrUrl}
                    alt="QR chia sẻ sản phẩm"
                    className="vt88-qr-img-in w-44 h-44 object-contain"
                  />
                ) : (
                  <div className="w-44 h-44 flex items-center justify-center text-[13px] text-muted">
                    Đang tạo mã QR...
                  </div>
                )}
              </div>
            </div>

            {shareQrUrl && (
              <button
                type="button"
                onClick={handleDownloadQr}
                aria-label="Tải mã QR"
                style={{ animationDelay: "180ms" }}
                className="vt88-sheet-fade-up mt-3 w-10 h-10 rounded-full bg-brand-soft text-brand flex items-center justify-center active:opacity-80"
              >
                <DocumentDownload size={20} variant="Linear" />
              </button>
            )}
          </div>

          <div
            style={{ animationDelay: "180ms" }}
            className="vt88-sheet-fade-up mt-5 grid grid-cols-2 gap-3"
          >
            <Button
              size="md"
              onClick={() => shareProductViaZalo(product, customer?.phone)}
            >
              Chia sẻ qua Zalo
            </Button>
            <Button
              variant="soft"
              size="md"
              onClick={handleCopyShareLink}
            >
              {copiedLink ? "Đã sao chép ✓" : "Sao chép link"}
            </Button>
          </div>
        </div>
      </Sheet>
    </Page>
  );
}
