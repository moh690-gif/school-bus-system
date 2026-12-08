"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertCircle,
  Check,
  Crosshair,
  Globe,
  Link2,
  Map as MapIcon,
  MapPin,
} from "lucide-react";

interface LeafletMapPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

function extractCoordsFromText(
  input: string
): { lat: number; lng: number } | null {
  const cleaned = input.trim();
  if (!cleaned) return null;

  // Match patterns like @17.532962,44.213658 or q=17.532962,44.213658 or 17.532962, 44.213658
  const atMatch = cleaned.match(/@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const la = Number(atMatch[1]);
    const ln = Number(atMatch[2]);
    if (la >= -90 && la <= 90 && ln >= -180 && ln <= 180) {
      return { lat: Number(la.toFixed(6)), lng: Number(ln.toFixed(6)) };
    }
  }

  const pairMatch = cleaned.match(/(-?\d{1,2}\.\d{3,})\s*[,،\s]\s*(-?\d{1,3}\.\d{3,})/);
  if (pairMatch) {
    const la = Number(pairMatch[1]);
    const ln = Number(pairMatch[2]);
    if (la >= -90 && la <= 90 && ln >= -180 && ln <= 180) {
      return { lat: Number(la.toFixed(6)), lng: Number(ln.toFixed(6)) };
    }
  }

  return null;
}

export default function LeafletMapPicker({
  lat,
  lng,
  onChange,
  heightClass = "h-80 md:h-96",
}: LeafletMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const streetLayerRef = useRef<L.TileLayer | null>(null);
  const satelliteLayerRef = useRef<L.TileLayer | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [mapMode, setMapMode] = useState<"satellite" | "street">("satellite");
  const [locating, setLocating] = useState(false);
  const [pasteInput, setPasteInput] = useState("");
  const [gpsNotice, setGpsNotice] = useState<{
    type: "success" | "warning";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const customPin = L.divIcon({
      className: "cds-custom-pin",
      html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;cursor:grab;">
        <div style="position:absolute;inset:0;border-radius:9999px;background:rgba(232,93,42,0.22);border:2px solid #E85D2A;"></div>
        <div style="width:16px;height:16px;border-radius:9999px;background:#1B5DA6;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(10,25,47,0.45);"></div>
      </div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    const schoolPin = L.divIcon({
      className: "cds-school-pin",
      html: `<div style="padding:3px 9px;border-radius:9999px;background:#111827;color:#FFFFFF;font-size:10px;font-weight:700;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;">موقع المدرسة (CDS)</div>`,
      iconSize: [96, 24],
      iconAnchor: [48, 12],
    });

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 17,
      maxZoom: 20,
      zoomControl: true,
    });

    const streetLayer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap",
        maxNativeZoom: 19,
        maxZoom: 20,
      }
    );

    const satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "&copy; Esri Satellite",
        maxNativeZoom: 19,
        maxZoom: 20,
      }
    );

    // Default to Satellite for exact rooftop & gate precision
    satelliteLayer.addTo(map);
    streetLayerRef.current = streetLayer;
    satelliteLayerRef.current = satelliteLayer;

    L.marker([17.532962, 44.213658], {
      icon: schoolPin,
      interactive: false,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: customPin,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      setGpsNotice({
        type: "success",
        text: "تم تثبيت إحداثيات بوابة المنزل بدقة بسحب الدبوس.",
      });
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat: newLat, lng: newLng } = e.latlng;
      marker.setLatLng([newLat, newLng]);
      onChangeRef.current(Number(newLat.toFixed(6)), Number(newLng.toFixed(6)));
      setGpsNotice({
        type: "success",
        text: "تم تحديد الموقع بنقرة على الخريطة.",
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      streetLayerRef.current = null;
      satelliteLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const street = streetLayerRef.current;
    const sat = satelliteLayerRef.current;
    if (!map || !street || !sat) return;

    if (mapMode === "satellite") {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [mapMode]);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      const current = markerRef.current.getLatLng();
      if (
        Math.abs(current.lat - lat) > 0.000005 ||
        Math.abs(current.lng - lng) > 0.000005
      ) {
        markerRef.current.setLatLng([lat, lng]);
        mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 17));
      }
    }
  }, [lat, lng]);

  const handleApplyPastedLocation = () => {
    const coords = extractCoordsFromText(pasteInput);
    if (!coords) {
      setGpsNotice({
        type: "warning",
        text: "لم يتم التعرف على إحداثيات صالحة في النص. الصق رابط خرائط قوقل الكامل أو الإحداثيات مثل: 17.532962, 44.213658",
      });
      return;
    }
    onChangeRef.current(coords.lat, coords.lng);
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
      mapRef.current.setView([coords.lat, coords.lng], 18);
    }
    setPasteInput("");
    setGpsNotice({
      type: "success",
      text: `تم استخراج وتثبيت الموقع بدقة (${coords.lat}, ${coords.lng}).`,
    });
  };

  const handleUseGPS = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGpsNotice({
        type: "warning",
        text: "المتصفح لا يدعم تحديد الموقع التلقائي (GPS). استخدم وضع القمر الصناعي واسحب الدبوس فوق المنزل.",
      });
      return;
    }

    if (
      !window.isSecureContext &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      setGpsNotice({
        type: "warning",
        text: "متصفح الجوال يتطلب رابط HTTPS لتفعيل GPS. يمكنك سحب الدبوس على القمر الصناعي مباشرة.",
      });
      return;
    }

    setLocating(true);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        const accuracyMeters = Math.round(pos.coords.accuracy || 0);
        onChangeRef.current(nextLat, nextLng);
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([nextLat, nextLng]);
          mapRef.current.setView([nextLat, nextLng], 18);
        }
        setLocating(false);
        setGpsNotice({
          type: "success",
          text:
            accuracyMeters > 0
              ? `تم تحديد موقعك عبر GPS بدقة تقارب ${accuracyMeters} متر. حرّك الدبوس فوق بوابة البيت للتأكيد.`
              : "تم تحديد موقعك الحالي عبر GPS بنجاح.",
        });
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setGpsNotice({
            type: "warning",
            text: "تم رفض إذن الموقع (GPS). فعّل إذن الموقع من المتصفح أو اسحب الدبوس فوق المنزل يدوياً.",
          });
        } else if (err.code === 2) {
          setGpsNotice({
            type: "warning",
            text: "إشارة GPS ضعيفة حالياً. حرّك الدبوس فوق سطح المنزل في عرض القمر الصناعي.",
          });
        } else {
          setGpsNotice({
            type: "warning",
            text: "انتهت مهلة GPS. تأكد من تفعيل الموقع في الهاتف أو حدد المنزل يدوياً على الخريطة.",
          });
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Top Controls: Satellite / Street Switcher + High-Accuracy GPS */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setMapMode("satellite")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
              mapMode === "satellite"
                ? "bg-[#111827] text-white"
                : "text-slate-600 hover:text-[#111827]"
            }`}
          >
            <Globe className="h-3 w-3" />
            <span>قمر صناعي (دقيق)</span>
          </button>
          <button
            type="button"
            onClick={() => setMapMode("street")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
              mapMode === "street"
                ? "bg-[#111827] text-white"
                : "text-slate-600 hover:text-[#111827]"
            }`}
          >
            <MapIcon className="h-3 w-3" />
            <span>خريطة الشوارع</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseGPS}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5DA6] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#111827] disabled:opacity-60"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>{locating ? "جاري الالتقاط..." : "تحديد موقعي الحالي (GPS)"}</span>
        </button>
      </div>

      {/* Paste Google Maps Link or Exact Coordinates */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 px-1">
          <Link2 className="h-4 w-4 shrink-0 text-[#E85D2A]" />
          <input
            type="text"
            dir="ltr"
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleApplyPastedLocation();
              }
            }}
            placeholder="الصق رابط Google Maps أو الإحداثيات (17.5329, 44.2136)"
            className="w-full text-right text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleApplyPastedLocation}
          className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#F4F5F7] px-3.5 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#1B5DA6] hover:text-white"
        >
          <Check className="h-3.5 w-3.5" />
          <span>تثبيت الإحداثيات</span>
        </button>
      </div>

      <div
        ref={containerRef}
        className={`w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1 text-[11px] text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-[#E85D2A]" />
          <span>حرّك الدبوس فوق بوابة المنزل مباشرة في عرض القمر الصناعي</span>
        </span>
        <span className="font-semibold tabular-nums text-[#0A192F]" dir="ltr">
          {lat.toFixed(6)}, {lng.toFixed(6)}
        </span>
      </div>

      {gpsNotice && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
            gpsNotice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{gpsNotice.text}</span>
        </div>
      )}
    </div>
  );
}
