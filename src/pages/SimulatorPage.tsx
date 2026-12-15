import React, { useEffect, useState } from "react";
import { Loader2, RotateCcw, SlidersHorizontal } from "lucide-react";
import { apiRequest } from "../lib/api";
import { formatPct } from "../lib/format";
import type { SchemaResponse, SimulateResponse } from "../types/api";
import {
  FeatureFormSections,
  buildDefaultFeatureValues,
  validateFeatureValuesClient,
} from "../components/FeatureFormSections";
import {
  ErrorAlert,
  InfoBanner,
  LoadingBlock,
  ShapFactorsChart,
  StatusBadge,
} from "../components/ui";
import { AlertSirenIcon } from "../components/icons";

export function SimulatorPage() {
  const [schemaData, setSchemaData] = useState<SchemaResponse | null>(null);
  const [features, setFeatures] = useState<Record<string, number>>({});
  const [simResult, setSimResult] = useState<SimulateResponse | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<SchemaResponse>("/api/v1/schema")
      .then((res) => {
        setSchemaData(res);
        const defaults = buildDefaultFeatureValues(res.features);
        setFeatures(defaults);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat skema."))
      .finally(() => setLoadingInit(false));
  }, []);

  const runSimulation = async (payloadFeatures: Record<string, number>) => {
    if (!schemaData) return;
    setError(null);
    const clientErr = validateFeatureValuesClient(payloadFeatures, schemaData.features);
    if (clientErr) {
      setError(clientErr);
      return;
    }
    setRunning(true);
    try {
      const res = await apiRequest<SimulateResponse>("/api/v1/assess/simulate", {
        method: "POST",
        body: { features: payloadFeatures, top_k_shap: 4 },
      });
      setSimResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulasi gagal dijalankan.");
    } finally {
      setRunning(false);
    }
  };

  const applyPreset = (type: "default" | "high" | "low") => {
    if (!schemaData) return;
    let next = buildDefaultFeatureValues(schemaData.features);
    if (type === "high") {
      next = {
        ...next,
        "Curricular units 1st sem (enrolled)": 6,
        "Curricular units 1st sem (approved)": 1,
        "Curricular units 1st sem (grade)": 8.5,
        "Curricular units 1st sem (evaluations)": 4,
        "Tuition fees up to date": 0,
        "Scholarship holder": 0,
        Debtor: 1,
        "Age at enrollment": 24,
      };
    } else if (type === "low") {
      next = {
        ...next,
        "Curricular units 1st sem (enrolled)": 6,
        "Curricular units 1st sem (approved)": 6,
        "Curricular units 1st sem (grade)": 15.0,
        "Curricular units 1st sem (evaluations)": 7,
        "Tuition fees up to date": 1,
        "Scholarship holder": 1,
        Debtor: 0,
        "Age at enrollment": 19,
      };
    }
    setFeatures(next);
    void runSimulation(next);
  };

  if (loadingInit) return <LoadingBlock label="Menyiapkan simulator..." />;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Simulator Intervensi (What-If)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Uji perubahan skenario akademik atau dukungan biaya secara instan tanpa menyimpan ke database kasus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset("default")}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nilai Bawaan
          </button>
          <button
            type="button"
            onClick={() => applyPreset("high")}
            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Skenario Risiko Tinggi
          </button>
          <button
            type="button"
            onClick={() => applyPreset("low")}
            className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            Skenario Setelah Intervensi
          </button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            void runSimulation(features);
          }}
          className="xl:col-span-7 bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4"
        >
          {schemaData && (
            <FeatureFormSections
              schema={schemaData.features}
              values={features}
              onChange={(col, v) => setFeatures((prev) => ({ ...prev, [col]: v }))}
              compact
            />
          )}
          <button
            type="submit"
            disabled={running}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="w-full py-2.5 px-4 rounded-xl text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {running ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <SlidersHorizontal className="w-4 h-4" />
            )}
            Jalankan Simulasi Skenario
          </button>
        </form>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4">
          {!simResult ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">Hasil Simulasi</p>
              <p className="text-xs text-slate-500 mt-1.5">
                Ubah salah satu angka (misalnya kelulusan mata kuliah atau pembayaran biaya kuliah) lalu jalankan simulasi.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">Hasil Simulasi Intervensi</h2>
                <StatusBadge
                  label={
                    simResult.prediction === 1 ? "Prioritas Pendampingan" : "Risiko Rendah"
                  }
                  tone={simResult.prediction === 1 ? "red" : "green"}
                  icon={
                    simResult.prediction === 1 ? (
                      <AlertSirenIcon className="w-3.5 h-3.5 shrink-0" />
                    ) : undefined
                  }
                />
              </div>

              <InfoBanner
                title="Simulasi Tidak Tersimpan"
                description="Hasil ini hanya untuk eksplorasi rencana pendampingan dan tidak mengubah data kasus maupun statistik."
              />

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 font-medium">Estimasi Risiko Simulasi</span>
                  <span className="text-base font-bold text-slate-800 tabular-nums">
                    {formatPct(simResult.risk_probability, 1)}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      simResult.prediction === 1 ? "bg-rose-500" : "bg-emerald-600"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round(simResult.risk_probability * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-800 mb-2">
                  Faktor Dominan pada Skenario Ini
                </h3>
                <ShapFactorsChart factors={simResult.top_factors} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
