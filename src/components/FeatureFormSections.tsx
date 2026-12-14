import type { FeatureSchemaItem } from "../types/api";

const GROUP_MAP: Array<{
  title: string;
  subtitle: string;
  columns: string[];
}> = [
  {
    title: "1. Capaian Akademik Semester 1",
    subtitle: "Catatan jumlah mata kuliah, nilai rata-rata (skala 0–20), dan evaluasi.",
    columns: [
      "Curricular units 1st sem (enrolled)",
      "Curricular units 1st sem (approved)",
      "Curricular units 1st sem (grade)",
      "Curricular units 1st sem (evaluations)",
    ],
  },
  {
    title: "2. Administrasi & Dukungan Finansial",
    subtitle: "Status ketepatan pembayaran biaya kuliah, beasiswa, dan tunggakan.",
    columns: [
      "Tuition fees up to date",
      "Scholarship holder",
      "Debtor",
    ],
  },
  {
    title: "3. Latar Belakang Akademik & Usia",
    subtitle: "Nilai ujian masuk, nilai pendidikan sebelumnya (0–200), dan usia pendaftaran.",
    columns: [
      "Admission grade",
      "Previous qualification (grade)",
      "Age at enrollment",
    ],
  },
];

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
    if (val === undefined || Number.isNaN(val)) {
      return `Nilai "${item.label_id}" wajib diisi dengan angka valid.`;
    }
    if ((item.dtype === "int" || item.dtype === "category") && !Number.isInteger(val)) {
      return `Nilai "${item.label_id}" wajib berupa bilangan bulat.`;
    }
    if (val < item.min || val > item.max) {
      return `Nilai "${item.label_id}" harus berada di rentang ${item.min} s.d. ${item.max}.`;
    }
  }
  const enrolled = values["Curricular units 1st sem (enrolled)"] ?? 0;
  const approved = values["Curricular units 1st sem (approved)"] ?? 0;
  if (approved > enrolled) {
    return `Jumlah mata kuliah lulus (${approved}) tidak boleh melebihi jumlah mata kuliah diambil (${enrolled}).`;
  }
  return null;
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
    <div className={compact ? "space-y-4" : "space-y-6"}>
      {GROUP_MAP.map((group) => {
        const items = group.columns.map((c) => byName[c]).filter(Boolean);
        if (!items.length) return null;
        return (
          <div
            key={group.title}
            className="rounded-2xl border border-[#E8EDF2] bg-[#FAFBFD] p-4 space-y-3"
          >
            <div>
              <h3 className="text-xs font-semibold text-slate-800">{group.title}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{group.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {items.map((item) => {
                const current = values[item.column_name] ?? item.default_value;
                const inputId = `feat-${item.column_name.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}`;
                return (
                  <div key={item.column_name} className="space-y-1">
                    <label
                      htmlFor={inputId}
                      className="block text-[11.5px] font-medium text-slate-700 leading-snug"
                    >
                      {item.label_id}
                    </label>
                    {item.dtype === "category" && item.options ? (
                      <select
                        id={inputId}
                        value={Number(current)}
                        onChange={(e) => onChange(item.column_name, Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
                      >
                        {item.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={inputId}
                        type="number"
                        min={item.min}
                        max={item.max}
                        step={item.dtype === "float" ? "any" : "1"}
                        value={Number.isNaN(current) ? "" : current}
                        onChange={(e) => {
                          const parsed =
                            item.dtype === "float"
                              ? parseFloat(e.target.value)
                              : parseInt(e.target.value, 10);
                          onChange(item.column_name, Number.isNaN(parsed) ? 0 : parsed);
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
                      />
                    )}
                    <p className="text-[10px] text-slate-400">
                      Rentang: {item.min} – {item.max}
                    </p>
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
