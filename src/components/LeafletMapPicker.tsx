"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { AlertCircle, Crosshair, MapPin } from "lucide-react";

interface LeafletMapPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

export default function LeafletMapPicker({
  lat,
  lng,
  onChange,
  heightClass = "h-72 md:h-80",
}: LeafletMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [locating, setLocating] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<{
    type: "success" | "warning";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const customPin = L.divIcon({
      className: "cds-custom-pin",
      html: `<div style="width:30px;height:30px;border-radius:9999px;background:#1B5DA6;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(10,25,47,0.35);display:flex;align-items:center;justify-content:center;cursor:grab;"><div style="width:9px;height:9px;border-radius:9999px;background:#E85D2A;"></div></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    const schoolPin = L.divIcon({
      className: "cds-school-pin",
      html: `<div style="padding:3px 8px;border-radius:9999px;background:#111827;color:#FFFFFF;font-size:10px;font-weight:700;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.3);white-space:nowrap;">موقع المدرسة</div>`,
      iconSize: [78, 24],
      iconAnchor: [39, 12],
    });

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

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
        text: "تم تحديث إحداثيات بوابة المنزل بسحب الدبوس.",
      });
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat: newLat, lng: newLng } = e.latlng;
      marker.setLatLng([newLat, newLng]);
      onChangeRef.current(Number(newLat.toFixed(6)), Number(newLng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      const current = markerRef.current.getLatLng();
      if (
        Math.abs(current.lat - lat) > 0.00001 ||
        Math.abs(current.lng - lng) > 0.00001
      ) {
        markerRef.current.setLatLng([lat, lng]);
        mapRef.current.panTo([lat, lng]);
      }
    }
  }, [lat, lng]);

  const handleUseGPS = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGpsNotice({
        type: "warning",
        text: "المتصفح لا يدعم تحديد الموقع التلقائي (GPS). يمكنك النقر على الخريطة أو سحب الدبوس مباشرة فوق المنزل.",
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
        text: "متصفح الجوال يحجب إذن GPS تلقائياً على الروابط غير المشفرة (HTTP). يمكنك النقر مباشرة على الخريطة وسحب الدبوس لتحديد المنزل بدقة.",
      });
      return;
    }

    setLocating(true);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChangeRef.current(nextLat, nextLng);
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([nextLat, nextLng]);
          mapRef.current.setView([nextLat, nextLng], 16);
        }
        setLocating(false);
        setGpsNotice({
          type: "success",
          text: "تم تحديد موقعك الحالي عبر GPS بنجاح.",
        });
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setGpsNotice({
            type: "warning",
            text: "تم رفض إذن الموقع (GPS) من المتصفح. اسمح بالوصول للموقع من إعدادات المتصفح أو انقر واسحب الدبوس على الخريطة يدوياً.",
          });
        } else if (err.code === 2) {
          setGpsNotice({
            type: "warning",
            text: "إشارة GPS غير متوفرة حالياً في جهازك. يرجى تحديد موقع البيت بسحب الدبوس على الخريطة.",
          });
        } else {
          setGpsNotice({
            type: "warning",
            text: "انتهت مهلة تحديد الموقع. تأكد من تفعيل الموقع في الجهاز أو اسحب الدبوس يدوياً بدقة.",
          });
        }
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <MapPin className="h-4 w-4 text-[#1B5DA6]" />
          <span>اسحب الدبوس أو انقر على الخريطة لتحديد بوابة المنزل بدقة</span>
        </div>
        <button
          type="button"
          onClick={handleUseGPS}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5DA6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B5DA6] transition-colors hover:bg-[#1B5DA6] hover:text-white disabled:opacity-60"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>{locating ? "جاري التحديد..." : "تحديد موقعي الحالي (GPS)"}</span>
        </button>
      </div>

      <div
        ref={containerRef}
        className={`w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="tabular-nums" dir="ltr">
          {lat.toFixed(5)}, {lng.toFixed(5)}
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
