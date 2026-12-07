import { ArrowRight2, SearchNormal1, TickCircle } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import Sheet from "@/components/ui/sheet";
import { supabase } from "@/lib/supabase";
import { shippingDraftAtom } from "@/state/atoms";
import type { ShippingAddress } from "@/types";

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  error?: string;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = "text",
  error,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-bold text-ink">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full h-12 px-3.5 rounded-[12px] border bg-surface-soft text-[14px] text-ink placeholder:text-muted-soft focus:outline-none focus:bg-surface transition-colors ${
          error ? "border-danger" : "border-hairline focus:border-brand"
        }`}
      />
      {error && <p className="text-[12px] text-danger">{error}</p>}
    </div>
  );
}

interface PickerTriggerProps {
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onClick: () => void;
}

function PickerTrigger({
  label,
  value,
  placeholder,
  required,
  disabled,
  loading,
  error,
  onClick,
}: PickerTriggerProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-bold text-ink">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`w-full h-12 px-3.5 rounded-[12px] border bg-surface-soft text-[14px] text-left flex items-center justify-between transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
          error ? "border-danger" : "border-hairline active:border-brand"
        }`}
      >
        <span className={value ? "text-ink font-medium truncate" : "text-muted-soft truncate"}>
          {loading ? "Đang tải..." : value || placeholder}
        </span>
        <ArrowRight2 size={16} variant="Linear" className="text-muted shrink-0 ml-sm" />
      </button>
      {error && <p className="text-[12px] text-danger">{error}</p>}
    </div>
  );
}

interface PickerSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  options: { id: string; name: string }[];
  selectedId: string;
  onSelect: (item: { id: string; name: string }) => void;
}

function PickerSheet({
  open,
  onClose,
  title,
  options,
  selectedId,
  onSelect,
}: PickerSheetProps) {
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSearch("");
      const t = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, search]);

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="px-base pb-md">
        <div className="relative">
          <SearchNormal1
            size={18}
            variant="Linear"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Tìm ${title.toLowerCase()}...`}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-hairline bg-surface-soft text-[14px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-brand focus:bg-surface transition-colors"
          />
        </div>
      </div>

      <div className="max-h-[50vh] overflow-y-auto overscroll-contain divide-y divide-hairline-soft">
        {filtered.length === 0 ? (
          <div className="px-base py-xl text-center text-muted text-[14px]">
            Không tìm thấy kết quả
          </div>
        ) : (
          filtered.map((item) => {
            const isSelected = String(item.id) === String(selectedId);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-base py-3 text-left transition-colors active:bg-surface-soft ${
                  isSelected ? "bg-brand-soft/60" : ""
                }`}
              >
                <span
                  className={`text-[14px] leading-[1.4] ${
                    isSelected ? "text-brand font-bold" : "text-ink"
                  }`}
                >
                  {item.name}
                </span>
                {isSelected && (
                  <TickCircle size={18} variant="Bold" className="text-brand shrink-0" />
                )}
              </button>
            );
          })
        )}
      </div>
    </Sheet>
  );
}

export default function ShippingAddressPage() {
  const navigate = useNavigate();
  const setShipping = useSetAtom(shippingDraftAtom);
  const current = useAtomValue(shippingDraftAtom);

  const [form, setForm] = useState<ShippingAddress>({
    full_name: current.full_name ?? "",
    phone_number: current.phone_number ?? "",
    address: current.address ?? "",
    ward: current.ward ?? "",
    district: current.district ?? "",
    province: current.province ?? "",
    commune_id: current.commune_id ?? "",
    district_id: current.district_id ?? "",
    province_id: current.province_id ?? "",
    full_address: current.full_address ?? "",
    notes: current.notes ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingAddress, string>>>({});

  const [provinces, setProvinces] = useState<{ id: string; name: string }[]>([]);
  const [districts, setDistricts] = useState<{ id: string; name: string }[]>([]);
  const [communes, setCommunes] = useState<{ id: string; name: string }[]>([]);

  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingCommunes, setLoadingCommunes] = useState(false);

  const [openPicker, setOpenPicker] = useState<"province" | "district" | "commune" | null>(null);

  useEffect(() => {
    setLoadingProvinces(true);
    supabase.functions
      .invoke("pancake-proxy", { body: { action: "get-provinces" } })
      .then(({ data }) => {
        if (data?.success) setProvinces(data.data);
      })
      .finally(() => setLoadingProvinces(false));
  }, []);

  useEffect(() => {
    if (!form.province_id) {
      setDistricts([]);
      return;
    }
    setLoadingDistricts(true);
    supabase.functions
      .invoke("pancake-proxy", {
        body: { action: "get-districts", province_id: form.province_id },
      })
      .then(({ data }) => {
        if (data?.success) setDistricts(data.data);
      })
      .finally(() => setLoadingDistricts(false));
  }, [form.province_id]);

  useEffect(() => {
    if (!form.district_id) {
      setCommunes([]);
      return;
    }
    setLoadingCommunes(true);
    supabase.functions
      .invoke("pancake-proxy", {
        body: { action: "get-communes", district_id: form.district_id },
      })
      .then(({ data }) => {
        if (data?.success) setCommunes(data.data);
      })
      .finally(() => setLoadingCommunes(false));
  }, [form.district_id]);

  const set = (field: keyof ShippingAddress) => (v: string) =>
    setForm((prev) => ({ ...prev, [field]: v }));

  const validate = () => {
    const errs: typeof errors = {};
    if (!form.full_name.trim()) errs.full_name = "Vui lòng nhập tên người nhận";
    if (!form.phone_number.trim()) errs.phone_number = "Vui lòng nhập số điện thoại";
    else if (!/^(0|\+84)\d{8,10}$/.test(form.phone_number.replace(/\s/g, "")))
      errs.phone_number = "Số điện thoại không hợp lệ";
    if (!form.address.trim()) errs.address = "Vui lòng nhập địa chỉ cụ thể";
    if (!form.commune_id?.trim()) errs.ward = "Vui lòng chọn phường/xã";
    if (!form.district_id?.trim()) errs.district = "Vui lòng chọn quận/huyện";
    if (!form.province_id?.trim()) errs.province = "Vui lòng chọn tỉnh/thành phố";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSave = () => {
    if (!validate()) return;
    const full_address = [form.address, form.ward, form.district, form.province]
      .filter(Boolean)
      .join(", ");
    setShipping({ ...form, full_address });
    navigate("/checkout", { replace: true });
  };

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-[calc(96px+env(safe-area-inset-bottom))]">
        {/* Thông tin người nhận */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card space-y-3">
          <h2 className="text-[15px] font-bold text-ink">Thông tin người nhận</h2>
          <Field
            label="Họ và tên"
            value={form.full_name}
            onChange={set("full_name")}
            placeholder="Nguyễn Văn An"
            required
            error={errors.full_name}
          />
          <Field
            label="Số điện thoại"
            value={form.phone_number}
            onChange={set("phone_number")}
            placeholder="0901 234 567"
            type="tel"
            required
            error={errors.phone_number}
          />
        </section>

        {/* Địa chỉ giao hàng */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card space-y-3">
          <h2 className="text-[15px] font-bold text-ink">Địa chỉ giao hàng</h2>
          <PickerTrigger
            label="Tỉnh / Thành phố"
            value={form.province}
            placeholder="Chọn tỉnh / thành phố"
            required
            loading={loadingProvinces}
            error={errors.province}
            onClick={() => setOpenPicker("province")}
          />
          <PickerTrigger
            label="Quận / Huyện"
            value={form.district}
            placeholder="Chọn quận / huyện"
            required
            disabled={!form.province_id}
            loading={loadingDistricts}
            error={errors.district}
            onClick={() => setOpenPicker("district")}
          />
          <PickerTrigger
            label="Phường / Xã"
            value={form.ward}
            placeholder="Chọn phường / xã"
            required
            disabled={!form.district_id}
            loading={loadingCommunes}
            error={errors.ward}
            onClick={() => setOpenPicker("commune")}
          />
          <Field
            label="Số nhà, tên đường"
            value={form.address}
            onChange={set("address")}
            placeholder="123 Đường Lê Lợi"
            required
            error={errors.address}
          />
        </section>

        {/* Ghi chú */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card space-y-1.5">
          <label className="text-[15px] font-bold text-ink block">
            Ghi chú (tùy chọn)
          </label>
          <textarea
            value={form.notes ?? ""}
            onChange={(e) => set("notes")(e.target.value)}
            placeholder="Hướng dẫn giao hàng, giờ giao..."
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-[12px] border border-hairline bg-surface-soft text-[14px] leading-[1.5] text-ink placeholder:text-muted-soft focus:outline-none focus:border-brand focus:bg-surface transition-colors resize-none"
          />
        </section>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
        <Button fullWidth onClick={onSave}>
          Lưu địa chỉ
        </Button>
      </div>

      {/* Picker Sheets */}
      <PickerSheet
        open={openPicker === "province"}
        onClose={() => setOpenPicker(null)}
        title="Tỉnh / Thành phố"
        options={provinces}
        selectedId={form.province_id || ""}
        onSelect={(item) => {
          setForm((prev) => ({
            ...prev,
            province_id: String(item.id),
            province: item.name,
            district_id: "",
            district: "",
            commune_id: "",
            ward: "",
          }));
        }}
      />
      <PickerSheet
        open={openPicker === "district"}
        onClose={() => setOpenPicker(null)}
        title="Quận / Huyện"
        options={districts}
        selectedId={form.district_id || ""}
        onSelect={(item) => {
          setForm((prev) => ({
            ...prev,
            district_id: String(item.id),
            district: item.name,
            commune_id: "",
            ward: "",
          }));
        }}
      />
      <PickerSheet
        open={openPicker === "commune"}
        onClose={() => setOpenPicker(null)}
        title="Phường / Xã"
        options={communes}
        selectedId={form.commune_id || ""}
        onSelect={(item) => {
          setForm((prev) => ({
            ...prev,
            commune_id: String(item.id),
            ward: item.name,
          }));
        }}
      />
    </Page>
  );
}
