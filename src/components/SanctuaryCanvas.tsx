import React, { useEffect, useRef, useState } from 'react';
import { SANCTUARY_STRUCTURES } from '../data/homelabData';
import { SanctuaryScene, type SanctuaryHoverInfo } from '../three/SanctuaryScene';
import type { EnvironmentSettings, StructureId } from '../types/kaminari';
import { computeLightingState } from '../utils/environmentTime';
import { StatusSeal } from './KaminariCrest';

interface SanctuaryCanvasProps {
  settings: EnvironmentSettings;
  effectiveHour: number;
  focusedStructure: StructureId | null;
  onSelectStructure: (id: StructureId) => void;
}

export function SanctuaryCanvas({
  settings,
  effectiveHour,
  focusedStructure,
  onSelectStructure,
}: SanctuaryCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SanctuaryScene | null>(null);
  const selectCallbackRef = useRef(onSelectStructure);
  selectCallbackRef.current = onSelectStructure;

  const [hoverInfo, setHoverInfo] = useState<SanctuaryHoverInfo | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const useFallback2D = settings.lowPerformanceMode || webglUnavailable;

  useEffect(() => {
    if (useFallback2D) {
      sceneRef.current?.dispose();
      sceneRef.current = null;
      return;
    }

    const el = mountRef.current;
    if (!el) return;

    const instance = new SanctuaryScene(el, settings, effectiveHour, {
      onHoverStructure: (info) => setHoverInfo(info),
      onSelectStructure: (id) => selectCallbackRef.current(id),
      onWebglUnavailable: () => setWebglUnavailable(true),
    });
    sceneRef.current = instance;

    return () => {
      instance.dispose();
      sceneRef.current = null;
      setHoverInfo(null);
    };
    // Mount WebGL canvas once per 3D/2D mode toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useFallback2D]);

  useEffect(() => {
    sceneRef.current?.applyEnvironmentState(settings, effectiveHour);
  }, [settings, effectiveHour]);

  useEffect(() => {
    sceneRef.current?.focusStructure(focusedStructure);
  }, [focusedStructure]);

  const hoveredStructure = hoverInfo
    ? SANCTUARY_STRUCTURES.find((s) => s.id === hoverInfo.structureId)
    : null;

  const lighting = computeLightingState(effectiveHour);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden select-none"
      data-testid="sanctuary-viewport"
      data-phase={lighting.phase}
      data-render-mode={useFallback2D ? '2d-fallback' : 'webgl-3d'}
    >
      {!useFallback2D ? (
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive 3D Kaminari Japanese Solarpunk Sanctuary"
        />
      ) : (
        <Sanctuary2DFallback
          lighting={lighting}
          onSelectStructure={onSelectStructure}
        />
      )}

      {/* Contextual structure hover tooltip */}
      {hoverInfo && hoveredStructure && (
        <div
          className="fixed z-30 pointer-events-none w-72 rounded-xl border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1]/95 dark:bg-[#111824]/95 px-4 py-3 shadow-lg transition-opacity duration-150"
          style={{
            left: Math.min(window.innerWidth - 304, Math.max(16, hoverInfo.screenX + 16)),
            top: Math.min(window.innerHeight - 150, Math.max(72, hoverInfo.screenY - 24)),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-lg font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
              {hoveredStructure.name}
            </span>
            <StatusSeal status={hoveredStructure.status} />
          </div>
          <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-400">
            {hoveredStructure.japaneseTitle} · {hoveredStructure.role}
          </p>
          <p className="mt-2 font-mono-tabular text-[11px] text-[#3d5a45] dark:text-[#75b085]">
            {hoveredStructure.summaryMetric}
          </p>
          <p className="mt-1.5 text-[11px] text-stone-500 dark:text-slate-400">
            Click structure to open {hoveredStructure.workspace}
          </p>
        </div>
      )}
    </div>
  );
}

function Sanctuary2DFallback({
  lighting,
  onSelectStructure,
}: {
  lighting: ReturnType<typeof computeLightingState>;
  onSelectStructure: (id: StructureId) => void;
}) {
  return (
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{
        background: `linear-gradient(180deg, ${lighting.skyTopHex} 0%, ${lighting.skyHorizonHex} 58%, ${lighting.hemiGroundHex} 100%)`,
      }}
    >
      {/* Architectural vector sanctuary panorama for Low-Performance / No-WebGL mode */}
      <svg
        viewBox="0 0 1200 700"
        className="w-full h-full object-cover opacity-90"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M0 440 L180 300 L390 400 L610 250 L840 385 L1040 280 L1200 390 L1200 700 L0 700 Z" fill="#2b3c36" opacity="0.55" />
        <path d="M0 490 Q320 430 600 470 T1200 450 L1200 700 L0 700 Z" fill="#354b38" />
        <path d="M0 575 Q450 545 780 580 T1200 560 L1200 630 Q750 615 400 635 T0 610 Z" fill="#3b6f78" opacity="0.82" />
        {/* Fortress silhouette */}
        <g transform="translate(530, 295)">
          <rect x="20" y="90" width="100" height="55" fill="#4f5452" />
          <rect x="30" y="45" width="80" height="45" fill="#ebe4d4" />
          <rect x="55" y="52" width="30" height="36" fill="#62b898" opacity="0.75" />
          <polygon points="10,48 70,18 130,48" fill="#2a323b" />
          <polygon points="26,22 70,-4 114,22" fill="#2a323b" />
        </g>
        {/* Vermilion Torii */}
        <g transform="translate(566, 485)">
          <rect x="10" y="18" width="6" height="56" fill="#b63928" />
          <rect x="52" y="18" width="6" height="56" fill="#b63928" />
          <rect x="0" y="14" width="68" height="6" fill="#b63928" />
          <rect x="4" y="28" width="60" height="4" fill="#b63928" />
        </g>
      </svg>

      {/* Interactive hotspots in 2D fallback mode */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-3xl px-4 mt-16">
          {SANCTUARY_STRUCTURES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStructure(s.id)}
              className="text-left rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1]/90 dark:bg-[#121923]/90 px-3 py-2 hover:border-[#b48a3e] transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc] truncate">
                  {s.name}
                </span>
                <StatusSeal status={s.status} compact />
              </div>
              <p className="text-[11px] text-stone-600 dark:text-slate-400 truncate mt-0.5">
                {s.role}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
