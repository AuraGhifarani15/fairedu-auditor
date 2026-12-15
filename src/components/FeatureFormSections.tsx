import { useEffect, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";
import type { FeatureSchemaItem } from "../types/api";

/**
 * Label ringkas + keterangan tooltip per kolom. Nama kolom (column_name) tetap
 * mengikuti feature_schema.json; label_id asli dipakai sebagai cadangan.
 */
const FIELD_COPY: Record<string, { label: string; hint: string; example?: string }> = {
  "Curricular units 1st sem (enrolled)": {
    label: "Mata kuliah diambil",
    hint: "Jumlah mata kuliah yang diambil mahasiswa pada Semester 1. Dihitung per mata kuliah, bukan SKS.",
    example: "6",
  },
  "Curricular units 1st sem (approved)": {
    label: "Mata kuliah lulus",
    hint: "Jumlah mata kuliah yang dinyatakan lulus di Semester 1. Tidak boleh lebih banyak dari mata kuliah diambil.",
    example: "5",
  },
  "Curricular units 1st sem (grade)": {
    label: "Rata-rata nilai",
    hint: "Rata-rata nilai mata kuliah Semester 1 dengan skala 0–20. Untuk desimal boleh pakai koma atau titik, misalnya 12,5.",
    example: "12,5",
  },
  "Curricular units 1st sem (evaluations)": {
    label: "Jumlah evaluasi/ujian",
    hint: "Total evaluasi yang diikuti selama Semester 1 (ujian, kuis, atau tugas berbobot), termasuk yang hasilnya tidak lulus.",
    example: "8",
  },
  "Tuition fees up to date": {
    label: "Biaya kuliah dibayar tepat waktu",
    hint: "Apakah pembayaran biaya kuliah mahasiswa saat ini lancar dan tidak terlambat.",
  },
  "Scholarship holder": {
    label: "Penerima beasiswa",
    hint: "Apakah mahasiswa sedang menerima beasiswa.",
  },
  Debtor: {
    label: "Memiliki tunggakan",
    hint: "Apakah mahasiswa masih memiliki tunggakan biaya kepada kampus.",
  },
  "Admission grade": {
    label: "Nilai ujian masuk",
    hint: "Nilai seleksi masuk perguruan tinggi dalam skala 0–200. Desimal boleh pakai koma, misalnya 126,4.",
    example: "126,4",
  },
  "Previous qualification (grade)": {
    label: "Nilai pendidikan sebelumnya",
    hint: "Nilai akhir pendidikan sebelum kuliah (mis. SMA/sederajat) dalam skala 0–200. Desimal boleh pakai koma.",
    example: "133,1",
  },
  "Age at enrollment": {
    label: "Usia saat mendaftar",
    hint: "Usia mahasiswa (dalam tahun) ketika pertama kali mendaftar kuliah.",
    example: "19",
  },
};

const GROUP_MAP: Array<{ title: string; columns: string[] }> = [
  {
    title: "Capaian Akademik",
    columns: [
      "Curricular units 1st sem (enrolled)",
      "Curricular units 1st sem (approved)",
      "Curricular units 1st sem (grade)",
      "Curricular units 1st sem (evaluations)",
    ],
  },
  {
    title: "Administrasi & Keuangan",
    columns: ["Tuition fees up to date", "Scholarship holder", "Debtor"],
  },
  {
    title: "Latar Belakang Masuk",
    columns: ["Admission grade", "Previous qualification (grade)", "Age at enrollment"],
  },
];

export function featureLabel(item: FeatureSchemaItem): string {
  return FIELD_COPY[item.column_name]?.label ?? item.label_id;
}

export function formatNumberId(value: number): string {
  if (Number.isNaN(value)) return "";
  return String(value).replace(".", ",");
}

/** Ubah teks input (koma/titik) menjadi angka; kosong -> NaN. */
export function parseNumberId(raw: string): number {
  const cleaned = raw.trim().replace(",", ".");
  if (cleaned === "" || cleaned === ".") return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
}

export function buildDefaultFeatureValues(
  schema: FeatureSchemaItem[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of schema) {
    out[item.column_name] = Number(item.default_value);
  }
  return out;
}

export function validateFeatureValuesClient(
  values: Record<string, number>,
  schema: FeatureSchemaItem[],
): string | null {
  for (const item of schema) {
    const val = values[item.column_name];
    const label = featureLabel(item);
    if (val === undefined || Number.isNaN(val)) {
      return `"${label}" wajib diisi dengan angka.`;
    }
    if ((item.dtype === "int" || item.dtype === "category") && !Number.isInteger(val)) {
      return `"${label}" harus berupa bilangan bulat (tanpa koma).`;
    }
    if (val < item.min || val > item.max) {
      return `"${label}" harus di antara ${formatNumberId(item.min)} dan ${formatNumberId(item.max)}.`;
    }
  }
  const enrolled = values["Curricular units 1st sem (enrolled)"] ?? 0;
  const approved = values["Curricular units 1st sem (approved)"] ?? 0;
  if (approved > enrolled) {
    return `Mata kuliah lulus (${approved}) tidak boleh lebih banyak dari mata kuliah diambil (${enrolled}).`;
  }
  return null;
}

function FieldHint({ text }: { text: string }) {
  return (
    <span className="relative inline-flex group align-middle">
      <span
        tabIndex={0}
        role="button"
        aria-label={text}
        className="inline-flex text-slate-400 hover:text-[var(--brand-primary)] focus:text-[var(--brand-primary)] focus:outline-none cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 bottom-full z-30 mb-2 w-60 -translate-x-1/2 translate-y-1 rounded-xl bg-slate-800 px-3 py-2 text-[11px] font-normal leading-relaxed text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
      >
        {text}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
      </span>
    </span>
  );
}

function NumericField({
  id,
  item,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  item: FeatureSchemaItem;
  value: number;
  onChange: (next: number) => void;
  placeholder?: string;
}) {
  const isFloat = item.dtype === "float";
  const [draft, setDraft] = useState<string>(formatNumberId(value));
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Sinkronkan jika nilai diubah dari luar (mis. preset simulator / reset form).
  useEffect(() => {
    const parsed = parseNumberId(draftRef.current);
    const same = (Number.isNaN(parsed) && Number.isNaN(value)) || parsed === value;
    if (!same) setDraft(formatNumberId(value));
  }, [value]);

  return (
    <input
      id={id}
      type="text"
      inputMode={isFloat ? "decimal" : "numeric"}
      autoComplete="off"
      value={draft}
      placeholder={placeholder}
      onChange={(e) => {
        const raw = e.target.value;
        const pattern = isFloat ? /^\d*([.,]\d*)?$/ : /^\d*$/;
        if (!pattern.test(raw)) return;
        setDraft(raw);
        onChange(parseNumberId(raw));
      }}
      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white tabular-nums placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
    />
  );
}

export function FeatureFormSections({
  schema,
  values,
  onChange,
  compact = false,
}: {
  schema: FeatureSchemaItem[];
  values: Record<string, number>;
  onChange: (columnName: string, nextValue: number) => void;
  compact?: boolean;
}) {
  const byName: Record<string, FeatureSchemaItem> = {};
  for (const item of schema) {
    byName[item.column_name] = item;
  }

  return (
    <div className={compact ? "space-y-4" : "space-y-5"}>
      {GROUP_MAP.map((group) => {
        const items = group.columns.map((c) => byName[c]).filter(Boolean);
        if (!items.length) return null;
        return (
          <div
            key={group.title}
            className="rounded-2xl border border-[#E8EDF2] bg-[#FAFBFD] p-4 space-y-3"
          >
            <h3 className="text-xs font-semibold text-slate-800">{group.title}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {items.map((item) => {
                const copy = FIELD_COPY[item.column_name];
                const current = values[item.column_name] ?? Number(item.default_value);
                const inputId = `feat-${item.column_name.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}`;
                const isCategory = item.dtype === "category" && item.options;
                const rangeText = isCategory
                  ? ""
                  : ` Nilai yang diterima: ${formatNumberId(item.min)}–${formatNumberId(item.max)}.`;
                const hint = (copy?.hint ?? item.label_id) + rangeText;
                return (
                  <div key={item.column_name} className="space-y-1">
                    <label
                      htmlFor={inputId}
                      className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-700 leading-snug"
                    >
                      {featureLabel(item)}
                      <FieldHint text={hint} />
                    </label>
                    {isCategory ? (
                      <select
                        id={inputId}
                        value={Number(current)}
                        onChange={(e) => onChange(item.column_name, Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
                      >
                        {item.options!.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <NumericField
                        id={inputId}
                        item={item}
                        value={current}
                        placeholder={copy?.example ? `Contoh: ${copy.example}` : undefined}
                        onChange={(next) => onChange(item.column_name, next)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
