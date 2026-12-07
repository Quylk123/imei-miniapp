import {
  ArrowRight2,
  DocumentText,
  Headphone,
  Receipt2,
  ScanBarcode,
  SearchNormal1,
  Simcard1,
  User,
} from "iconsax-react";
import { useAtomValue } from "jotai";
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import BannerCarousel from "@/components/home/banner-carousel";
import CategoryStrip from "@/components/home/category-strip";
import { SearchOverlay } from "@/components/home/search-pill";
import {
  BannerSkeleton,
  CategoryStripSkeleton,
  HomeUtilitiesSkeleton,
  ProductCardSkeleton,
} from "@/components/common/skeleton";
import PageHero from "@/components/layout/page-hero";
import ProductCard from "@/components/product/product-card";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { daysUntil } from "@/lib/format";
import brandLogo from "@/static/figma/brand-logo.png";
import heroSim5g from "@/static/figma/hero-sim-5g.png";
import {
  authInitializedAtom,
  bannersAtom,
  catalogLoadingAtom,
  categoriesAtom,
  customerAtom,
  featuredProductsAtom,
  myImeisAtom,
  productsAtom,
} from "@/state/atoms";

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const customer = useAtomValue(customerAtom);
  const authInitialized = useAtomValue(authInitializedAtom);
  const categories = useAtomValue(categoriesAtom);
  const products = useAtomValue(productsAtom);
  const featured = useAtomValue(featuredProductsAtom);
  const banners = useAtomValue(bannersAtom);
  const loading = useAtomValue(catalogLoadingAtom);
  const myImeis = useAtomValue(myImeisAtom);

  const simAttentionCount = useMemo(() => {
    return myImeis.filter((im) => {
      if (im.status === "pending_activation" || im.status === "locked") return true;
      if (im.status === "activated" && im.expiry_date) return daysUntil(im.expiry_date) <= 30;
      return false;
    }).length;
  }, [myImeis]);

  const catalogRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!categoryId) return products;
    return products.filter((p) => p.category === categoryId);
  }, [categoryId, products]);

  const searchTerm = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!searchTerm) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(searchTerm) ||
        p.description.toLowerCase().includes(searchTerm),
    );
  }, [searchTerm, products]);

  const activeCategory = categories.find((c) => c.id === categoryId);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const pickCategoryFromSearch = (id: string) => {
    closeSearch();
    setCategoryId(id);
    setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const openProtected = (path: string, reason: string) => {
    if (!customer) {
      navigate("/auth", { state: { redirectTo: path, reason } });
      return;
    }
    navigate(path);
  };

  const handleHeroSimAction = () => {
    const simCategory = categories.find((c) => c.name.toLowerCase().includes("sim"));
    if (simCategory) {
      setCategoryId(simCategory.id);
      setQuery("");
      setTimeout(() => {
        catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
      return;
    }
    openProtected("/my-imei", "Đăng nhập để xem danh sách SIM của bạn.");
  };

  const showAllCatalog = () => {
    setCategoryId(null);
    setQuery("");
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const displayedProducts = useMemo(() => {
    if (categoryId) return filtered;
    return featured.length > 0 ? featured : products;
  }, [categoryId, filtered, featured, products]);

  const quickTools = [
    {
      icon: ScanBarcode,
      label: "Quét QR",
      onClick: () => navigate("/scan"),
    },
    {
      icon: DocumentText,
      label: "Hướng dẫn",
      onClick: () => navigate("/help/videos"),
    },
    {
      icon: Receipt2,
      label: "Đơn hàng",
      onClick: () => openProtected("/orders", "Đăng nhập để xem lịch sử đơn hàng của bạn."),
    },
    {
      icon: Headphone,
      label: "Hỗ trợ",
      onClick: () => navigate("/help"),
    },
  ];

  return (
    <Page
      hero={
        <PageHero
          leading={
            <img
              src={brandLogo}
              alt="Viễn Thông 88"
              className="h-7 w-auto object-contain"
            />
          }
          trailing={
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm kiếm sản phẩm"
              className="w-10 h-10 rounded-full bg-surface border border-hairline-soft flex items-center justify-center text-brand shadow-card active:bg-surface-subtle transition-colors"
            >
              <SearchNormal1 size={18} variant="Linear" />
            </button>
          }
        />
      }
    >
      <div className="space-y-lg">
        {(
          <>
            {/* Hero Banner */}
            <section>
              {loading ? (
                <BannerSkeleton />
              ) : banners.length > 0 ? (
                <BannerCarousel banners={banners} />
              ) : (
                <div className="vt88-hero-gradient rounded-[20px] p-5 aspect-[16/9] flex flex-col justify-center relative overflow-hidden text-white shadow-card">
                  {/* Decorative concentric rings */}
                  <div className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full border border-white/10" />
                  <div className="pointer-events-none absolute -right-4 -bottom-4 w-32 h-32 rounded-full border border-white/15" />

                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0 z-10">
                      <div className="w-7 h-1 rounded-full bg-accent mb-2.5" />
                      <div className="text-[11px] font-bold uppercase tracking-[0.6px] text-white/85">
                        SIM DATA 5G
                      </div>
                      <h2 className="text-[22px] leading-[1.2] font-bold mt-1 tracking-[-0.3px]">
                        Kết nối dễ dàng
                      </h2>
                      <p className="text-[12px] leading-[1.4] text-white/85 mt-1">
                        Chọn SIM và gói cước phù hợp.
                      </p>
                      <button
                        type="button"
                        onClick={handleHeroSimAction}
                        className="mt-4 inline-flex items-center justify-center h-9 px-5 rounded-[12px] bg-surface text-brand text-[13px] font-bold active:bg-brand-soft transition-colors"
                      >
                        Xem SIM
                      </button>
                    </div>
                    <img
                      src={heroSim5g}
                      alt="SIM Data 5G"
                      className="w-28 h-28 object-contain shrink-0 relative z-10"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Danh mục sản phẩm */}
            <section>
              <h2 className="text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px] mb-3">
                Danh mục sản phẩm
              </h2>
              {loading ? (
                <CategoryStripSkeleton />
              ) : (
                <CategoryStrip
                  categories={categories}
                  activeId={categoryId}
                  onChange={setCategoryId}
                />
              )}
            </section>

            {/* Tiện ích bento grid */}
            <section>
              <h2 className="text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px] mb-3">
                Tiện ích
              </h2>
              {loading ? (
                <HomeUtilitiesSkeleton />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => openProtected("/my-imei", "Đăng nhập để xem danh sách SIM của bạn.")}
                    className="vt88-orange-gradient rounded-[20px] p-4 text-white flex flex-col justify-between min-h-[144px] relative overflow-hidden text-left shadow-card active:opacity-95 active:scale-[0.985] transition-all duration-150"
                  >
                    <div className="pointer-events-none absolute -right-6 -top-6 w-24 h-24 rounded-full border border-white/20" />
                    <div className="pointer-events-none absolute -right-2 -top-2 w-16 h-16 rounded-full border border-white/15" />

                    <div className="flex items-start justify-between gap-2 relative z-10">
                      <span className="w-10 h-10 rounded-[12px] bg-surface text-accent flex items-center justify-center shadow-card">
                        <Simcard1 size={20} variant="Linear" />
                      </span>
                      {customer && myImeis.length > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-white/20 text-white text-[11px] font-bold tabular-nums backdrop-blur-sm">
                          {myImeis.length} SIM
                        </span>
                      )}
                    </div>

                    <div className="mt-4 relative z-10">
                      <div className="text-[16px] leading-[1.25] font-bold">
                        SIM Của Tôi
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1 text-[12px] font-medium text-white/90">
                        <span className="truncate">
                          {customer && myImeis.length > 0
                            ? simAttentionCount > 0
                              ? `${simAttentionCount} SIM cần gia hạn`
                              : "Tất cả đang ổn định"
                            : "Quản lý & gia hạn nhanh"}
                        </span>
                        <ArrowRight2 size={14} variant="Linear" className="shrink-0" />
                      </div>
                    </div>
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    {quickTools.map((tool) => {
                      const ToolIcon = tool.icon;
                      return (
                        <button
                          key={tool.label}
                          type="button"
                          onClick={tool.onClick}
                          className="bg-surface rounded-[16px] border border-hairline-soft p-2.5 flex flex-col items-center justify-center gap-1.5 shadow-card active:bg-surface-soft active:scale-95 transition-all duration-150"
                        >
                          <span className="w-9 h-9 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center">
                            <ToolIcon size={18} variant="Linear" />
                          </span>
                          <span className="text-[11px] leading-[1.2] font-semibold text-ink">
                            {tool.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* Sản phẩm nổi bật / Danh sách sản phẩm */}
        <section ref={catalogRef}>
          {(
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px]">
                {activeCategory ? activeCategory.name : "Sản phẩm nổi bật"}
              </h2>
              {loading ? (
                <div aria-hidden="true" className="h-4 w-16 rounded-[6px] vt88-shimmer" />
              ) : categoryId ? (
                <button
                  type="button"
                  onClick={() => setCategoryId(null)}
                  className="text-[13px] font-semibold text-brand"
                >
                  Tất cả
                </button>
              ) : (
                products.length > featured.length && (
                  <button
                    type="button"
                    onClick={showAllCatalog}
                    className="text-[13px] font-semibold text-brand"
                  >
                    Xem thêm
                  </button>
                )
              )}
            </div>
          )}

          {loading ? (
            <div role="status" className="space-y-3">
              <span className="sr-only">Đang tải sản phẩm...</span>
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="bg-surface rounded-[16px] border border-hairline-soft py-xl px-base text-center">
              <div className="text-[15px] font-bold text-ink">
                Không có sản phẩm phù hợp
              </div>
              <div className="text-[13px] text-muted mt-1">
                Thử từ khoá khác hoặc đổi danh mục.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Prompt liên kết thành viên cho khách vãng lai */}
        {!loading && authInitialized && !customer && (
          <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-[12px] bg-brand-soft flex items-center justify-center text-brand shrink-0">
                <User size={20} variant="Linear" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] leading-[1.3] font-bold text-ink">
                  Liên kết thành viên
                </div>
                <div className="text-[12px] leading-[1.4] text-muted mt-0.5">
                  Quản lý SIM, gia hạn và theo dõi đơn hàng
                </div>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  navigate("/auth", {
                    state: { reason: "Đăng nhập để dùng đầy đủ ứng dụng." },
                  })
                }
              >
                Liên kết
              </Button>
            </div>
          </section>
        )}
      </div>

      <SearchOverlay
        open={searchOpen}
        value={query}
        onChange={setQuery}
        onClose={closeSearch}
      >
        {!searchTerm ? (
          <div className="space-y-lg">
            {categories.length > 0 && (
              <section>
                <h3 className="text-[14px] font-bold text-ink mb-2.5">Tìm theo danh mục</h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => pickCategoryFromSearch(c.id)}
                      className="h-9 px-3.5 rounded-full bg-surface border border-hairline-soft text-[13px] font-semibold text-ink active:bg-brand-soft active:border-brand active:text-brand transition-colors"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {featured.length > 0 && (
              <section>
                <h3 className="text-[14px] font-bold text-ink mb-2.5">Gợi ý cho bạn</h3>
                <div className="space-y-3">
                  {featured.slice(0, 3).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : searchResults.length === 0 ? (
          <div className="flex flex-col items-center text-center pt-10 px-6">
            <span className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center">
              <SearchNormal1 size={28} variant="Linear" />
            </span>
            <div className="text-[15px] font-bold text-ink mt-4">
              Không tìm thấy “{query.trim()}”
            </div>
            <div className="text-[13px] text-muted mt-1">
              Thử từ khoá khác hoặc chọn danh mục bên dưới.
            </div>
            {categories.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickCategoryFromSearch(c.id)}
                    className="h-9 px-3.5 rounded-full bg-surface border border-hairline-soft text-[13px] font-semibold text-ink active:bg-brand-soft transition-colors"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <section>
            <div className="text-[13px] text-muted mb-2.5">
              {searchResults.length} sản phẩm phù hợp
            </div>
            <div className="space-y-3">
              {searchResults.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </SearchOverlay>
    </Page>
  );
}
